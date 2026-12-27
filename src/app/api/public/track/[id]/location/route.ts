import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const locationSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  status: z.enum(["OUT_FOR_DELIVERY", "DELIVERED"]).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`rider-loc:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many location updates" },
      { status: 429 },
    );
  }

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = locationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid GPS coordinates are required" }, { status: 400 });
  }

  const order = await db.order.findFirst({
    where: {
      OR: [{ id }, { invoiceNumber: id.toUpperCase() }],
    },
    select: { id: true, status: true },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.status === "CANCELLED") {
    return NextResponse.json({ error: "Order is cancelled" }, { status: 400 });
  }

  const updated = await db.order.update({
    where: { id: order.id },
    data: {
      riderLat: parsed.data.lat,
      riderLng: parsed.data.lng,
      riderLocationUpdatedAt: new Date(),
      ...(parsed.data.status ? { status: parsed.data.status } : {}),
    },
    select: {
      id: true,
      status: true,
      riderLat: true,
      riderLng: true,
      riderLocationUpdatedAt: true,
    },
  });

  return NextResponse.json({
    ok: true,
    location: {
      ...updated,
      riderLocationUpdatedAt: updated.riderLocationUpdatedAt?.toISOString() ?? null,
    },
  });
}
