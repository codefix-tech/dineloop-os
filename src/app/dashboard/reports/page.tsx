import { IndianRupee, Receipt, ShoppingBag, TrendingUp, BarChart3 } from "lucide-react";
import { db } from "@/server/db";
import { requireTenantSession, getRestaurantPlan } from "@/server/auth";
import { canAccessModule } from "@/lib/plans";
import { PlanGate } from "@/components/dashboard/plan-gate";
import { formatPaiseToInr } from "@/lib/currency";

export const dynamic = "force-dynamic";

const PAYMENT_STYLES: Record<string, { bar: string; badge: string }> = {
  UPI: { bar: "from-emerald-500 to-teal-400", badge: "bg-emerald-50 text-emerald-700" },
  CASH: { bar: "from-orange-500 to-amber-400", badge: "bg-orange-50 text-orange-700" },
  CARD: { bar: "from-emerald-800 to-emerald-500", badge: "bg-emerald-50 text-emerald-900" },
  UNPAID: { bar: "from-slate-400 to-slate-300", badge: "bg-slate-100 text-slate-600" },
};

export default async function DashboardReportsPage() {
  const session = await requireTenantSession(["OWNER", "MANAGER"]);
  const plan = await getRestaurantPlan(session.restaurantId);
  if (!canAccessModule(plan, "REPORTS")) {
    return <PlanGate featureName="Sales & GST Reports" currentPlan={plan} requiredPlan="FULL_POS" />;
  }

  const orders = await db.order.findMany({
    where: {
      restaurantId: session.restaurantId,
      status: { not: "CANCELLED" },
    },
    include: { items: true },
    orderBy: { createdAt: "desc" },
  });

  const grossPaise = orders.reduce((s, o) => s + o.totalPaise, 0);
  const taxPaise = orders.reduce((s, o) => s + o.taxPaise, 0);
  const discountPaise = orders.reduce((s, o) => s + o.discountPaise, 0);

  const paymentTotals = new Map<string, number>();
  const itemCounts = new Map<string, { name: string; qty: number; revenuePaise: number }>();

  for (const o of orders) {
    paymentTotals.set(o.paymentMethod, (paymentTotals.get(o.paymentMethod) ?? 0) + o.totalPaise);
    for (const item of o.items) {
      const key = item.menuItemId ?? item.name;
      const prev = itemCounts.get(key) ?? {
        name: item.name,
        qty: 0,
        revenuePaise: 0,
      };
      prev.qty += item.quantity;
      prev.revenuePaise += item.unitPaise * item.quantity;
      itemCounts.set(key, prev);
    }
  }

  const topDishes = Array.from(itemCounts.values())
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 8);
  const maxDishRevenue = Math.max(1, ...topDishes.map((d) => d.revenuePaise));

  const kpis = [
    {
      label: "Gross Sales",
      value: formatPaiseToInr(grossPaise),
      icon: IndianRupee,
      pedestal: "from-emerald-500 to-teal-500 shadow-emerald-500/25",
      tint: "from-emerald-50/80 to-white/90 border-emerald-100/80",
    },
    {
      label: "Total Orders",
      value: String(orders.length),
      icon: ShoppingBag,
      pedestal: "from-amber-600 to-amber-500 shadow-amber-600/15",
      tint: "from-orange-50/80 to-white/90 border-orange-100/80",
    },
    {
      label: "GST Collected",
      value: formatPaiseToInr(taxPaise),
      icon: Receipt,
      pedestal: "from-emerald-900 to-emerald-800 shadow-emerald-900/15",
      tint: "from-emerald-50/80 to-white/90 border-emerald-100/80",
    },
    {
      label: "Discounts Given",
      value: formatPaiseToInr(discountPaise),
      icon: TrendingUp,
      pedestal: "from-slate-800 to-slate-700 shadow-slate-900/10",
      tint: "from-rose-50/80 to-white/90 border-rose-100/80",
    },
  ];

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-900 to-emerald-800 text-white shadow-md shadow-emerald-900/15">
          <BarChart3 className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">Sales &amp; Tax Reports</h1>
          <p className="text-sm text-slate-500">
            Revenue summary, GST collected, payment tender split, and top-selling dishes.
          </p>
        </div>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div
              key={k.label}
              className={`rounded-2xl border bg-gradient-to-br p-5 shadow-sm backdrop-blur-xl ${k.tint}`}
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {k.label}
                </span>
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${k.pedestal}`}
                >
                  <Icon className="h-4 w-4" />
                </span>
              </div>
              <p className="mt-3 text-2xl font-black text-slate-900">{k.value}</p>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Payment Mode Visual Bars */}
        <section className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
          <h2 className="text-base font-extrabold text-slate-900">Payment Mode Breakdown</h2>
          <p className="text-xs text-slate-500">Share of total revenue by settlement method.</p>

          <div className="mt-5 space-y-4">
            {["UPI", "CASH", "CARD", "UNPAID"].map((mode) => {
              const amount = paymentTotals.get(mode) ?? 0;
              const pct = grossPaise > 0 ? Math.round((amount / grossPaise) * 100) : 0;
              const style = PAYMENT_STYLES[mode] ?? PAYMENT_STYLES.UNPAID!;
              return (
                <div key={mode}>
                  <div className="mb-1.5 flex items-center justify-between text-xs">
                    <span className={`rounded-full px-2.5 py-0.5 font-bold ${style.badge}`}>
                      {mode}
                    </span>
                    <span className="font-bold text-slate-900">
                      {formatPaiseToInr(amount)}{" "}
                      <span className="font-medium text-slate-400">({pct}%)</span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100 p-0.5">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${style.bar}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top-Selling Dishes Visual Leaderboard */}
        <section className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
          <h2 className="text-base font-extrabold text-slate-900">Top-Selling Dishes</h2>
          <p className="text-xs text-slate-500">Best performers ranked by quantity sold.</p>

          {topDishes.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-slate-50 p-6 text-center text-sm text-slate-500">
              No dish sales recorded yet.
            </p>
          ) : (
            <div className="mt-5 space-y-3.5">
              {topDishes.map((d, idx) => {
                const widthPct = Math.max(8, Math.round((d.revenuePaise / maxDishRevenue) * 100));
                return (
                  <div key={d.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="flex items-center gap-2 font-bold text-slate-800">
                        <span className="flex h-5 w-5 items-center justify-center rounded-md bg-emerald-50 text-[10px] font-extrabold text-emerald-900">
                          {idx + 1}
                        </span>
                        {d.name}
                      </span>
                      <span className="font-bold text-slate-900">
                        {d.qty} sold • {formatPaiseToInr(d.revenuePaise)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-emerald-800 via-emerald-500 to-orange-400"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
