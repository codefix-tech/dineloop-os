import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";
import { hashPassword } from "@/lib/auth";
import { emailSchema } from "@/lib/validators/common";

const addStaffSchema = z.object({
  name: z.string().trim().min(2, "Staff name must be at least 2 characters").max(80),
  email: emailSchema,
  password: z.string().min(6, "Password must be at least 6 characters").max(80),
  role: z.enum(["MANAGER", "STAFF"]),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["OWNER"]);
  if (!auth.ok) return auth.response;
  const session = auth.session;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = addStaffSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message ?? "Valid name, email, password, and role required";
    return NextResponse.json({ error: firstErr }, { status: 400 });
  }

  const email = parsed.data.email.toLowerCase();
  const existingUser = await db.user.findUnique({
    where: { email },
    include: {
      memberships: { select: { restaurantId: true } },
    },
  });

  if (existingUser) {
    if (existingUser.id === session.userId) {
      return NextResponse.json(
        { error: "You cannot change your own OWNER role." },
        { status: 400 },
      );
    }

    const belongsToOtherRestaurant = existingUser.memberships.some(
      (m) => m.restaurantId !== session.restaurantId,
    );
    if (belongsToOtherRestaurant) {
      return NextResponse.json(
        { error: "This email is already registered to another restaurant. Use a unique email for staff." },
        { status: 409 },
      );
    }

    const membership = await db.restaurantMember.upsert({
      where: {
        restaurantId_userId: {
          restaurantId: session.restaurantId,
          userId: existingUser.id,
        },
      },
      update: { role: parsed.data.role },
      create: {
        restaurantId: session.restaurantId,
        userId: existingUser.id,
        role: parsed.data.role,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });

    return NextResponse.json({ ok: true, member: membership }, { status: 200 });
  }

  const membership = await db.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        name: parsed.data.name,
        passwordHash: hashPassword(parsed.data.password),
      },
    });

    return tx.restaurantMember.create({
      data: {
        restaurantId: session.restaurantId,
        userId: user.id,
        role: parsed.data.role,
      },
      include: { user: { select: { id: true, name: true, email: true } } },
    });
  });

  return NextResponse.json({ ok: true, member: membership }, { status: 201 });
}
