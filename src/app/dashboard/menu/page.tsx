import { db } from "@/server/db";
import { requireTenantSession, getRestaurantPlan } from "@/server/auth";
import { canAccessModule } from "@/lib/plans";
import { PlanGate } from "@/components/dashboard/plan-gate";
import { MenuManager } from "@/components/dashboard/menu-manager";

export const dynamic = "force-dynamic";

export default async function DashboardMenuPage() {
  const session = await requireTenantSession();
  const plan = await getRestaurantPlan(session.restaurantId);
  if (!canAccessModule(plan, "MENU")) {
    return <PlanGate featureName="Menu Catalog" currentPlan={plan} requiredPlan="FULL_POS" />;
  }

  const items = await db.menuItem.findMany({
    where: { restaurantId: session.restaurantId },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 px-6 py-6 md:h-[calc(100vh-4rem)] md:overflow-hidden">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold text-slate-900">Digital Menu</h1>
        <p className="text-sm text-slate-500">
          Add dishes or toggle availability in real time on your QR menu.
        </p>
      </div>
      <MenuManager items={items} />
    </main>
  );
}
