import { db } from "@/server/db";
import { requireTenantSession, getRestaurantPlan } from "@/server/auth";
import { canAccessModule } from "@/lib/plans";
import { PlanGate } from "@/components/dashboard/plan-gate";
import { CashDrawer, type CashSummary } from "@/components/dashboard/cash-drawer";

export const dynamic = "force-dynamic";

export default async function DashboardCashPage() {
  const session = await requireTenantSession(["OWNER", "MANAGER"]);
  const plan = await getRestaurantPlan(session.restaurantId);
  if (!canAccessModule(plan, "CASH")) {
    return <PlanGate featureName="Expenses & Cash Drawer" currentPlan={plan} requiredPlan="FULL_POS" />;
  }
  const since = new Date();
  since.setHours(0, 0, 0, 0);

  const [entries, todayOrders] = await Promise.all([
    db.cashEntry.findMany({
      where: { restaurantId: session.restaurantId, createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
    }),
    db.order.findMany({
      where: {
        restaurantId: session.restaurantId,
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

  const summary: CashSummary = {
    cashSalesPaise,
    upiSalesPaise,
    cardSalesPaise,
    cashInPaise,
    expensePaise,
    withdrawalPaise,
    expectedCashInDrawerPaise: cashSalesPaise + cashInPaise - expensePaise - withdrawalPaise,
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Expenses &amp; Cash Drawer</h1>
        <p className="text-sm text-slate-500">
          Track today&apos;s cash sales, expenses, withdrawals, and day-end drawer reconciliation.
        </p>
      </div>
      <CashDrawer
        initialSummary={summary}
        initialEntries={entries.map((e) => ({
          ...e,
          createdAt: e.createdAt.toISOString(),
        }))}
      />
    </main>
  );
}
