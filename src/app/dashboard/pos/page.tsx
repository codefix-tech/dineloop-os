import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { requireTenantSession, getRestaurantPlan } from "@/server/auth";
import { canAccessModule } from "@/lib/plans";
import { PlanGate } from "@/components/dashboard/plan-gate";
import { PosTerminal } from "@/components/dashboard/pos-terminal";

export const dynamic = "force-dynamic";

export default async function DashboardPosPage() {
  const session = await requireTenantSession();
  const plan = await getRestaurantPlan(session.restaurantId);
  if (!canAccessModule(plan, "POS")) {
    return <PlanGate featureName="POS Billing" currentPlan={plan} requiredPlan="FULL_POS" />;
  }

  const [restaurant, tables, openSessions, menuItems] = await Promise.all([
    db.restaurant.findUnique({
      where: { id: session.restaurantId },
      select: {
        name: true,
        phone: true,
        address: true,
        gstNumber: true,
        upiId: true,
        paymentQrDataUrl: true,
      },
    }),
    db.table.findMany({
      where: { restaurantId: session.restaurantId },
      orderBy: { label: "asc" },
      select: { id: true, label: true },
    }),
    db.tableSession.findMany({
      where: { restaurantId: session.restaurantId, status: "OPEN" },
      include: {
        orders: {
          where: { status: { not: "CANCELLED" } },
          select: { totalPaise: true },
        },
      },
    }),
    db.menuItem.findMany({
      where: { restaurantId: session.restaurantId },
      orderBy: [{ category: "asc" }, { name: "asc" }],
      select: {
        id: true,
        category: true,
        name: true,
        pricePaise: true,
        isVeg: true,
        isAvailable: true,
      },
    }),
  ]);

  if (!restaurant) {
    notFound();
  }

  const sessionByTableId = new Map(
    openSessions
      .filter((s) => s.tableId)
      .map((s) => [
        s.tableId!,
        {
          id: s.id,
          openedAt: s.openedAt.toISOString(),
          runningTotalPaise: s.orders.reduce((sum, o) => sum + o.totalPaise, 0),
        },
      ]),
  );

  return (
    <PosTerminal
      restaurantName={restaurant.name}
      restaurantPhone={restaurant.phone}
      restaurantAddress={restaurant.address}
      restaurantGstNumber={restaurant.gstNumber}
      restaurantUpiId={restaurant.upiId}
      restaurantPaymentQrDataUrl={restaurant.paymentQrDataUrl}
      tables={tables.map((t) => {
        const open = sessionByTableId.get(t.id);
        return {
          id: t.id,
          label: t.label,
          openSessionId: open?.id ?? null,
          openedAt: open?.openedAt ?? null,
          runningTotalPaise: open?.runningTotalPaise ?? 0,
        };
      })}
      menuItems={menuItems}
    />
  );
}
