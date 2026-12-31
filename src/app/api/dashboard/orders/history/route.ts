import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(undefined, "KDS");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  const dateParam = req.nextUrl.searchParams.get("date")?.trim() ?? "";

  let dateFilter: { gte: Date; lte: Date } | undefined;
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateParam)) {
    const start = new Date(`${dateParam}T00:00:00.000+05:30`);
    const end = new Date(`${dateParam}T23:59:59.999+05:30`);
    if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
      dateFilter = { gte: start, lte: end };
    }
  }

  const orders = await db.order.findMany({
    where: {
      restaurantId: session.restaurantId,
      ...(dateFilter ? { createdAt: dateFilter } : {}),
      ...(q
        ? {
            OR: [
              { invoiceNumber: { contains: q, mode: "insensitive" } },
              { guestName: { contains: q, mode: "insensitive" } },
              { customerPhone: { contains: q, mode: "insensitive" } },
              { id: { contains: q } },
              {
                items: {
                  some: { name: { contains: q, mode: "insensitive" } },
                },
              },
            ],
          }
        : {}),
    },
    include: {
      items: true,
      tableSession: {
        select: {
          status: true,
          paymentMethod: true,
          closedAt: true,
          table: { select: { label: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 250,
  });

  return NextResponse.json({
    ok: true,
    orders: orders.map((o) => ({
      id: o.id,
      invoiceNumber: o.invoiceNumber,
      orderType: o.orderType,
      guestName: o.guestName,
      customerPhone: o.customerPhone,
      deliveryAddress: o.deliveryAddress,
      status: o.status,
      paymentMethod: o.paymentMethod,
      subtotalPaise: o.subtotalPaise,
      taxPaise: o.taxPaise,
      totalPaise: o.totalPaise,
      discountPaise: o.discountPaise,
      couponCode: o.couponCode,
      notes: o.notes,
      createdAt: o.createdAt.toISOString(),
      items: o.items.map((item) => ({
        id: item.id,
        name: item.name,
        quantity: item.quantity,
        unitPaise: item.unitPaise,
      })),
      tableSession: {
        status: o.tableSession.status,
        paymentMethod: o.tableSession.paymentMethod,
        closedAt: o.tableSession.closedAt?.toISOString() ?? null,
        table: o.tableSession.table,
      },
    })),
  });
}
