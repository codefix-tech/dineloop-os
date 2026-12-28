import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(undefined, "KDS");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  const orders = await db.order.findMany({
    where: {
      restaurantId: session.restaurantId,
      ...(q
        ? {
            OR: [
              { invoiceNumber: { contains: q, mode: "insensitive" } },
              { guestName: { contains: q, mode: "insensitive" } },
              { id: { contains: q } },
            ],
          }
        : {}),
    },
    include: {
      items: { select: { name: true, quantity: true, unitPaise: true } },
      tableSession: { include: { table: { select: { label: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take: 15,
  });

  return NextResponse.json({
    ok: true,
    orders: orders.map((o) => ({
      id: o.id,
      invoiceNumber: o.invoiceNumber,
      orderType: o.orderType,
      guestName: o.guestName,
      tableLabel: o.tableSession.table?.label ?? o.orderType,
      paymentMethod: o.paymentMethod,
      paymentReference: o.paymentReference,
      status: o.status,
      subtotalPaise: o.subtotalPaise,
      taxPaise: o.taxPaise,
      discountPaise: o.discountPaise,
      totalPaise: o.totalPaise,
      createdAt: o.createdAt.toISOString(),
      items: o.items,
    })),
  });
}
