import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { getActiveTableOrders, placeTableOrder } from "@/server/services/order.service";

const createOrderSchema = z
  .object({
    restaurantSlug: z.string().min(2).max(80),
    tableToken: z.string().optional(),
    orderType: z.enum(["DINE_IN", "DELIVERY"]).default("DINE_IN"),
    guestName: z.string().trim().min(1, "Please enter your name").max(60),
    customerPhone: z.string().trim().max(20).optional(),
    deliveryAddress: z.string().trim().max(240).optional(),
    couponCode: z.string().trim().max(32).optional(),
    notes: z.string().trim().max(200).optional(),
    items: z
      .array(
        z.object({
          menuItemId: z.string().min(1),
          quantity: z.number().int().min(1).max(20),
        }),
      )
      .min(1, "Select at least one item"),
  })
  .superRefine((data, ctx) => {
    if (data.orderType === "DELIVERY") {
      if (!data.customerPhone || data.customerPhone.replace(/\D/g, "").length < 10) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["customerPhone"],
          message: "Enter a valid 10-digit mobile number for delivery",
        });
      }
      if (!data.deliveryAddress || data.deliveryAddress.trim().length < 6) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["deliveryAddress"],
          message: "Enter your full delivery address",
        });
      }
    }
  });

export async function GET(req: NextRequest) {
  const slug = req.nextUrl.searchParams.get("slug");
  const tableToken = req.nextUrl.searchParams.get("table") || undefined;

  if (!slug) {
    return NextResponse.json({ error: "Missing slug" }, { status: 400 });
  }

  const orders = await getActiveTableOrders({ restaurantSlug: slug, tableToken });
  return NextResponse.json({ ok: true, orders });
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`order:${ip}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid order details", details: parsed.error.flatten().fieldErrors },
      { status: 400 },
    );
  }

  try {
    const order = await placeTableOrder(parsed.data);
    return NextResponse.json({ ok: true, order }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not place order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
