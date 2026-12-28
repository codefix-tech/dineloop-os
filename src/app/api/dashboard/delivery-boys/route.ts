import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

const createSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(60),
  phone: z.string().trim().min(6, "Enter a valid phone number").max(20),
});

export async function GET() {
  const auth = await requireApiSession(undefined, "KDS");
  if (!auth.ok) return auth.response;

  const riders = await db.deliveryBoy.findMany({
    where: { restaurantId: auth.session.restaurantId, isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, phone: true },
  });

  return NextResponse.json({ ok: true, riders });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["OWNER", "MANAGER"], "KDS");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid rider details" },
      { status: 400 },
    );
  }

  const rider = await db.deliveryBoy.create({
    data: {
      restaurantId: auth.session.restaurantId,
      name: parsed.data.name,
      phone: parsed.data.phone,
    },
    select: { id: true, name: true, phone: true },
  });

  return NextResponse.json({ ok: true, rider }, { status: 201 });
}
