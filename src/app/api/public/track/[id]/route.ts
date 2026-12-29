import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`track:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please slow down." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } },
    );
  }

  const { id } = await context.params;
  const trimmed = id.trim();
  if (!trimmed || trimmed.length > 64) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const order = await db.order.findFirst({
    where: {
      OR: [{ id: trimmed }, { invoiceNumber: trimmed.toUpperCase() }],
    },
    select: {
      id: true,
      invoiceNumber: true,
      orderType: true,
      status: true,
      paymentMethod: true,
      guestName: true,
      deliveryAddress: true,
      deliveryBoyName: true,
      deliveryBoyPhone: true,
      riderLat: true,
      riderLng: true,
      riderLocationUpdatedAt: true,
      estimatedMinutes: true,
      feedbackRating: true,
      feedbackComment: true,
      subtotalPaise: true,
      taxPaise: true,
      discountPaise: true,
      totalPaise: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: {
          id: true,
          name: true,
          quantity: true,
          unitPaise: true,
        },
      },
      restaurant: {
        select: {
          name: true,
          slug: true,
          phone: true,
          address: true,
          googleReviewUrl: true,
        },
      },
    },
  });

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true, order });
}
