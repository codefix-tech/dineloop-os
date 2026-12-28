import { NextResponse } from "next/server";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

export async function GET() {
  const auth = await requireApiSession(undefined, "KDS");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const [orders, openSessions] = await Promise.all([
    db.order.findMany({
      where: {
        restaurantId: session.restaurantId,
        OR: [
          { tableSession: { status: "OPEN" } },
          {
            orderType: "DELIVERY",
            status: { notIn: ["DELIVERED", "CANCELLED"] },
          },
        ],
      },
      include: {
        items: true,
        tableSession: {
          include: { table: { select: { label: true } } },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    db.tableSession.findMany({
      where: { restaurantId: session.restaurantId, status: "OPEN" },
      include: {
        table: { select: { label: true } },
        orders: {
          where: { status: { not: "CANCELLED" } },
          select: { totalPaise: true },
        },
      },
      orderBy: { openedAt: "asc" },
    }),
  ]);

  return NextResponse.json({ ok: true, orders, openSessions });
}
