import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { env } from "@/lib/env";
import { requireApiSession } from "@/server/auth";

const updatePlanSchema = z.object({
  plan: z.enum(["RETENTION", "FULL_POS", "CUSTOM"]),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
});

function verifyRazorpaySignature(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  secret: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", params.secret)
    .update(`${params.orderId}|${params.paymentId}`)
    .digest("hex");
  const a = Buffer.from(expected, "hex");
  const b = Buffer.from(params.signature, "hex");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

export async function PATCH(req: NextRequest) {
  const auth = await requireApiSession(["OWNER"]);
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

  const isPaidUpgrade = parsed.data.plan !== "RETENTION";
  const razorpayConfigured = Boolean(env.RAZORPAY_KEY_ID && env.RAZORPAY_KEY_SECRET);

  if (isPaidUpgrade && razorpayConfigured) {
    const { razorpayOrderId, razorpayPaymentId, razorpaySignature } = parsed.data;
    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      return NextResponse.json(
        { error: "Payment verification required to upgrade plan." },
        { status: 402 },
      );
    }

    const valid = verifyRazorpaySignature({
      orderId: razorpayOrderId,
      paymentId: razorpayPaymentId,
      signature: razorpaySignature,
      secret: env.RAZORPAY_KEY_SECRET!,
    });
    if (!valid) {
      return NextResponse.json({ error: "Invalid Razorpay payment signature" }, { status: 400 });
    }
  }

  const updated = await db.restaurant.update({
    where: { id: auth.session.restaurantId },
    data: { plan: parsed.data.plan },
    select: { id: true, plan: true },
  });

  return NextResponse.json({ ok: true, plan: updated.plan });
}
