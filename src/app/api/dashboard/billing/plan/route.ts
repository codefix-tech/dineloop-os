import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { isRazorpayConfigured, verifyRazorpayPaymentSignature } from "@/lib/razorpay";
import { requireApiSession } from "@/server/auth";

const updatePlanSchema = z.object({
  plan: z.enum(["RETENTION", "FULL_POS", "CUSTOM"]),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireApiSession(["OWNER"], undefined, {
    allowPendingPayment: true,
  });
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription plan" }, { status: 400 });
  }

  if (isRazorpayConfigured()) {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: "Payment verification required before activating a plan." },
        { status: 402 },
      );
    }

    const valid = verifyRazorpayPaymentSignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
    });
    if (!valid) {
      return NextResponse.json({ error: "Invalid Razorpay payment signature" }, { status: 400 });
    }
  }

  const updated = await db.restaurant.update({
    where: { id: auth.session.restaurantId },
    data: {
      plan: parsed.data.plan,
      ...(isRazorpayConfigured()
        ? {
            subscriptionStatus: "ACTIVE",
            subscriptionPaidAt: new Date(),
            lastPaymentId: parsed.data.razorpayPaymentId,
          }
        : {}),
    },
    select: { id: true, plan: true, subscriptionStatus: true },
  });

  return NextResponse.json({
    ok: true,
    plan: updated.plan,
    subscriptionStatus: updated.subscriptionStatus,
  });
}
