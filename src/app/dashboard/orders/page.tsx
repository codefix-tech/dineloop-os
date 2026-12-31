import { db } from "@/server/db";
import { requireTenantSession, getRestaurantPlan } from "@/server/auth";
import { canAccessModule } from "@/lib/plans";
import { PlanGate } from "@/components/dashboard/plan-gate";
import { OrdersBoard, type KotOrder, type OpenTableSession } from "@/components/dashboard/orders-board";

export const dynamic = "force-dynamic";

export default async function DashboardOrdersPage() {
  const session = await requireTenantSession();
  const plan = await getRestaurantPlan(session.restaurantId);
  if (!canAccessModule(plan, "KDS")) {
    return <PlanGate featureName="Kitchen Display (KDS)" currentPlan={plan} requiredPlan="FULL_POS" />;
  }

  const [restaurant, orders, openSessions, tables, riders] = await Promise.all([
    db.restaurant.findUnique({
      where: { id: session.restaurantId },
      select: {
        name: true,
        slug: true,
        address: true,
        phone: true,
        gstNumber: true,
        gstPercent: true,
        logoDataUrl: true,
        billPaperWidth: true,
        billFooterText: true,
        printerName: true,
      },
    }),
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
        items: { select: { id: true, name: true, quantity: true, unitPaise: true } },
        tableSession: { include: { table: { select: { label: true } } } },
      },
      orderBy: { createdAt: "desc" },
      take: 60,
    }),
    db.tableSession.findMany({
      where: { restaurantId: session.restaurantId, status: "OPEN" },
      include: {
        table: { select: { id: true, label: true } },
        orders: {
          where: { status: { not: "CANCELLED" } },
          select: { totalPaise: true },
        },
      },
      orderBy: { openedAt: "asc" },
    }),
    db.table.findMany({
      where: { restaurantId: session.restaurantId },
      orderBy: { label: "asc" },
      select: { id: true, label: true },
    }),
    db.deliveryBoy.findMany({
      where: { restaurantId: session.restaurantId, isActive: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, phone: true },
    }),
  ]);

  const serializedOrders: KotOrder[] = orders.map((o) => ({
    ...o,
    createdAt: o.createdAt.toISOString(),
  }));

  const serializedSessions: OpenTableSession[] = openSessions.map((s) => ({
    ...s,
    openedAt: s.openedAt.toISOString(),
  }));

  return (
    <main className="mx-auto max-w-6xl px-6 py-8 print:m-0 print:max-w-none print:p-0">
      <OrdersBoard
        initialOrders={serializedOrders}
        initialSessions={serializedSessions}
        tables={tables}
        initialRiders={riders}
        restaurant={restaurant ?? undefined}
      />
    </main>
  );
}
