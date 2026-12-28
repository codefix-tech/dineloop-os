import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

const closeSchema = z
  .object({
    paymentMethod: z.enum(["CASH", "UPI", "CARD"]).default("UPI"),
    paymentReference: z.string().trim().max(40).optional(),
  })
  .optional();

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(undefined, "POS");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  let paymentMethod: "CASH" | "UPI" | "CARD" = "UPI";
  let paymentReference: string | null = null;
  try {
    const raw = await req.json();
    const parsed = closeSchema.safeParse(raw);
    if (parsed.success && parsed.data) {
      paymentMethod = parsed.data.paymentMethod;
      paymentReference = parsed.data.paymentReference || null;
    }
  } catch {
    // Optional body
  }

  const { id } = await context.params;
  const updated = await db.$transaction(async (tx) => {
    const res = await tx.tableSession.updateMany({
      where: { id, restaurantId: session.restaurantId, status: "OPEN" },
      data: {
        status: "CLOSED",
        paymentMethod,
        paymentReference,
        closedAt: new Date(),
      },
    });
    if (res.count === 0) return 0;

    await tx.order.updateMany({
      where: { tableSessionId: id, paymentMethod: "UNPAID" },
      data: { paymentMethod, paymentReference },
    });
    return res.count;
  });

  if (updated === 0) {
    return NextResponse.json({ error: "Open table session not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
