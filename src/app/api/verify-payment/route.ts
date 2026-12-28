import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";
import { isRazorpayConfigured, verifyRazorpayPaymentSignature } from "@/lib/razorpay";

const verifySchema = z.object({
  razorpay_order_id: z.string().trim().min(1, "Missing razorpay_order_id"),
  razorpay_payment_id: z.string().trim().min(1, "Missing razorpay_payment_id"),
  razorpay_signature: z.string().trim().min(1, "Missing razorpay_signature"),
  plan: z.enum(["RETENTION", "FULL_POS", "CUSTOM"]).optional(),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["OWNER", "MANAGER"], undefined, {
    allowPendingPayment: true,
  });
  if (!auth.ok) return auth.response;

  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      { error: "Razorpay credentials are not configured on the server" },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Missing payment verification fields" },
      { status: 400 },
    );
  }

  const isValid = verifyRazorpayPaymentSignature({
    orderId: parsed.data.razorpay_order_id,
    paymentId: parsed.data.razorpay_payment_id,
    signature: parsed.data.razorpay_signature,
  });

  if (!isValid) {
    return NextResponse.json(
      { ok: false, error: "Invalid payment signature. Payment not verified." },
      { status: 400 },
    );
  }

  await db.restaurant.update({
    where: { id: auth.session.restaurantId },
    data: {
      ...(parsed.data.plan ? { plan: parsed.data.plan } : {}),
      subscriptionStatus: "ACTIVE",
      subscriptionPaidAt: new Date(),
      lastPaymentId: parsed.data.razorpay_payment_id,
    },
  });

  return NextResponse.json({
    ok: true,
    verified: true,
    order_id: parsed.data.razorpay_order_id,
    payment_id: parsed.data.razorpay_payment_id,
    ...(parsed.data.plan ? { plan: parsed.data.plan } : {}),
  });
}
