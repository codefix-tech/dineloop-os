import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiSession } from "@/server/auth";
import { getRazorpayClient, isRazorpayConfigured } from "@/lib/razorpay";
import { logger } from "@/lib/logger";

const createOrderSchema = z.object({
  amount: z
    .number({ invalid_type_error: "Amount must be a number in paise" })
    .int("Amount must be an integer in paise")
    .min(100, "Minimum amount is 100 paise (₹1)"),
  currency: z.string().trim().toUpperCase().length(3).default("INR"),
  receipt: z.string().trim().min(1).max(40).optional(),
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

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid order request" },
      { status: 400 },
    );
  }

  try {
    const razorpay = getRazorpayClient();
    const receipt =
      parsed.data.receipt ?? `rcpt_${auth.session.restaurantId.slice(-8)}_${Date.now().toString(36)}`;

    const order = await razorpay.orders.create({
      amount: parsed.data.amount,
      currency: parsed.data.currency,
      receipt: receipt.slice(0, 40),
      notes: {
        restaurantId: auth.session.restaurantId,
        ...(parsed.data.plan ? { plan: parsed.data.plan } : {}),
      },
    });

    return NextResponse.json({
      order_id: order.id,
      amount: order.amount,
      currency: order.currency,
    });
  } catch (err) {
    logger.error({ err }, "Razorpay create-order failed");
    const statusCode =
      typeof err === "object" && err !== null && "statusCode" in err
        ? Number((err as { statusCode?: unknown }).statusCode)
        : 500;

    if (statusCode === 401) {
      return NextResponse.json(
        { error: "Razorpay authentication failed. Check API keys." },
        { status: 401 },
      );
    }

    return NextResponse.json(
      { error: "Could not create Razorpay order right now." },
      { status: 500 },
    );
  }
}
