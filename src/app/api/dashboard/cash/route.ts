import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

export const dynamic = "force-dynamic";

const createEntrySchema = z.object({
  type: z.enum(["CASH_IN", "EXPENSE", "WITHDRAWAL"]),
  amountRupees: z.number().positive("Amount must be greater than 0").max(1_000_000),
  category: z.string().trim().min(2).max(50),
  note: z.string().trim().max(200).optional(),
});

function startOfToday(): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function GET() {
  const auth = await requireApiSession(["OWNER", "MANAGER"], "CASH");
  if (!auth.ok) return auth.response;
  const restaurantId = auth.session.restaurantId;
  const since = startOfToday();

  const [entries, todayOrders] = await Promise.all([
    db.cashEntry.findMany({
      where: { restaurantId, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
    }),
    db.order.findMany({
      where: {
        restaurantId,
        status: { not: "CANCELLED" },
        createdAt: { gte: since },
      },
      select: { paymentMethod: true, totalPaise: true },
    }),
  ]);

  let cashSalesPaise = 0;
  let upiSalesPaise = 0;
  let cardSalesPaise = 0;
  for (const o of todayOrders) {
    if (o.paymentMethod === "CASH") cashSalesPaise += o.totalPaise;
    else if (o.paymentMethod === "UPI") upiSalesPaise += o.totalPaise;
    else if (o.paymentMethod === "CARD") cardSalesPaise += o.totalPaise;
  }

  let cashInPaise = 0;
  let expensePaise = 0;
  let withdrawalPaise = 0;
  for (const e of entries) {
    if (e.type === "CASH_IN") cashInPaise += e.amountPaise;
    else if (e.type === "EXPENSE") expensePaise += e.amountPaise;
    else if (e.type === "WITHDRAWAL") withdrawalPaise += e.amountPaise;
  }

  const expectedCashInDrawerPaise =
    cashSalesPaise + cashInPaise - expensePaise - withdrawalPaise;

  return NextResponse.json({
    ok: true,
    summary: {
      cashSalesPaise,
      upiSalesPaise,
      cardSalesPaise,
      cashInPaise,
      expensePaise,
      withdrawalPaise,
      expectedCashInDrawerPaise,
    },
    entries: entries.map((e) => ({
      ...e,
      createdAt: e.createdAt.toISOString(),
    })),
  });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["OWNER", "MANAGER"], "CASH");
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createEntrySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid cash entry" },
      { status: 400 },
    );
  }

  const entry = await db.cashEntry.create({
    data: {
      restaurantId: auth.session.restaurantId,
      type: parsed.data.type,
      amountPaise: Math.round(parsed.data.amountRupees * 100),
      category: parsed.data.category,
      note: parsed.data.note || null,
    },
  });

  return NextResponse.json(
    { ok: true, entry: { ...entry, createdAt: entry.createdAt.toISOString() } },
    { status: 201 },
  );
}
