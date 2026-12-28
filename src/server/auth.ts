import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken, type SessionPayload } from "@/lib/auth";
import { canAccessModule, type PlanFeatureKey } from "@/lib/plans";
import { db } from "@/server/db";

export type MemberRole = SessionPayload["role"];

export const getRestaurantSubscription = cache(async (restaurantId: string) => {
  const restaurant = await db.restaurant.findUnique({
    where: { id: restaurantId },
    select: { name: true, plan: true, subscriptionStatus: true },
  });
  return {
    name: restaurant?.name ?? "Restaurant",
    plan: restaurant?.plan ?? "FULL_POS",
    subscriptionStatus: restaurant?.subscriptionStatus ?? "ACTIVE",
  };
});

export const getRestaurantPlan = cache(async (restaurantId: string) => {
  const sub = await getRestaurantSubscription(restaurantId);
  return sub.plan;
});

export function hasRole(role: MemberRole, allowed?: MemberRole[]): boolean {
  if (!allowed || allowed.length === 0) return true;
  return allowed.includes(role);
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}

const resolveVerifiedMembership = cache(async (): Promise<SessionPayload | null> => {
  const session = await getSession();
  if (!session) return null;

  try {
    const membership = await db.restaurantMember.findUnique({
      where: {
        restaurantId_userId: {
          restaurantId: session.restaurantId,
          userId: session.userId,
        },
      },
      select: { role: true },
    });

    if (!membership) return null;
    // Always trust the live role from PostgreSQL over the cookie payload.
    return { ...session, role: membership.role };
  } catch {
    return null;
  }
});

/**
 * Verifies signed session + active tenant membership in PostgreSQL.
 * If allowedRoles is provided and the user's role is not permitted, redirects to /dashboard/orders.
 */
export async function requireTenantSession(allowedRoles?: MemberRole[]): Promise<SessionPayload> {
  const verified = await resolveVerifiedMembership();
  if (!verified) {
    redirect("/login");
  }

  if (!hasRole(verified.role, allowedRoles)) {
    redirect("/dashboard/orders");
  }

  return verified;
}

/**
 * API route guard: verifies signed session + live DB membership + optional RBAC roles + optional plan module.
 * Guarantees strict tenant isolation (restaurantId comes ONLY from the verified session).
 */
export async function requireApiSession(
  allowedRoles?: MemberRole[],
  requiredModule?: PlanFeatureKey,
  options?: { allowPendingPayment?: boolean },
): Promise<
  | { ok: true; session: SessionPayload }
  | { ok: false; response: NextResponse }
> {
  const verified = await resolveVerifiedMembership();
  if (!verified) {
    return {
      ok: false,
      response: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }

  if (!hasRole(verified.role, allowedRoles)) {
    return {
      ok: false,
      response: NextResponse.json(
        { error: "Forbidden: insufficient permissions for this action" },
        { status: 403 },
      ),
    };
  }

  const sub = await getRestaurantSubscription(verified.restaurantId);
  if (!options?.allowPendingPayment && sub.subscriptionStatus !== "ACTIVE") {
    return {
      ok: false,
      response: NextResponse.json(
        {
          error: "Payment required: please complete your subscription payment to access the dashboard.",
          code: "SUBSCRIPTION_PAYMENT_REQUIRED",
        },
        { status: 402 },
      ),
    };
  }

  if (requiredModule) {
    if (!canAccessModule(sub.plan, requiredModule)) {
      return {
        ok: false,
        response: NextResponse.json(
          {
            error: "This feature is not included in your current plan. Please upgrade to unlock it.",
            code: "PLAN_UPGRADE_REQUIRED",
          },
          { status: 403 },
        ),
      };
    }
  }

  return { ok: true, session: verified };
}
