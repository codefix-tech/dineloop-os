import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

const feedbackSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().trim().max(300).optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const ip = getClientIp(req.headers);
  const rl = checkRateLimit(`feedback:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many submissions. Please wait a minute." },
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

  const parsed = feedbackSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Please select a rating from 1 to 5 stars" }, { status: 400 });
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

  if (order.status !== "DELIVERED" && order.status !== "SERVED") {
    return NextResponse.json(
      { error: "Feedback can be submitted once the order is delivered or served." },
      { status: 400 },
    );
  }

  await db.order.update({
    where: { id: order.id },
    data: {
      feedbackRating: parsed.data.rating,
      feedbackComment: parsed.data.comment || null,
      feedbackAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true });
}
