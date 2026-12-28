import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { env } from "@/lib/env";
import { requireTenantSession } from "@/server/auth";
import { BillingPanel } from "@/components/dashboard/billing-panel";
import type { SubscriptionPlanId } from "@/lib/plans";

export const dynamic = "force-dynamic";

function parseCheckoutParam(raw?: string): SubscriptionPlanId | undefined {
  if (raw === "RETENTION" || raw === "FULL_POS" || raw === "CUSTOM") {
    return raw;
  }
  return undefined;
}

export default async function DashboardBillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const session = await requireTenantSession(["OWNER", "MANAGER"]);
  const { checkout } = await searchParams;

  const restaurant = await db.restaurant.findUnique({
    where: { id: session.restaurantId },
    select: { name: true, plan: true },
  });

  if (!restaurant) {
    notFound();
  }

  // Pass only the PUBLIC Razorpay key ID (never RAZORPAY_KEY_SECRET)
  const razorpayKeyId =
    process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || env.RAZORPAY_KEY_ID || "";

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Subscription Plans &amp; Billing</h1>
        <p className="text-sm text-slate-500">
          Choose the DineLoop OS plan that fits your restaurant. Features unlock immediately.
        </p>
      </div>
      <BillingPanel
        currentPlan={restaurant.plan}
        isOwner={session.role === "OWNER"}
        restaurantName={restaurant.name}
        razorpayKeyId={razorpayKeyId}
        autoCheckoutPlan={parseCheckoutParam(checkout)}
      />
    </main>
  );
}
