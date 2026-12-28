import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

const statusSchema = z.object({
  status: z
    .enum([
      "PENDING",
      "PREPARING",
      "READY",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "SERVED",
      "CANCELLED",
    ])
    .optional(),
  deliveryBoyName: z.string().trim().max(60).optional(),
  deliveryBoyPhone: z.string().trim().max(20).optional(),
  estimatedMinutes: z.number().int().min(1).max(240).nullable().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(undefined, "KDS");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = statusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid order update payload" }, { status: 400 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.status !== undefined) data.status = parsed.data.status;
  if (parsed.data.deliveryBoyName !== undefined) {
    data.deliveryBoyName = parsed.data.deliveryBoyName || null;
  }
  if (parsed.data.deliveryBoyPhone !== undefined) {
    data.deliveryBoyPhone = parsed.data.deliveryBoyPhone || null;
  }
  if (parsed.data.estimatedMinutes !== undefined) {
    data.estimatedMinutes = parsed.data.estimatedMinutes;
  }

  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No fields to update" }, { status: 400 });
  }

  const updated = await db.order.updateMany({
    where: { id, restaurantId: session.restaurantId },
    data,
  });

  if (updated.count === 0) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
