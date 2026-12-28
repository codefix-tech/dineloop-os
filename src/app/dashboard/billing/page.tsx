import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { requireTenantSession } from "@/server/auth";
import { BillingPanel } from "@/components/dashboard/billing-panel";

export const dynamic = "force-dynamic";

export default async function DashboardBillingPage() {
  const session = await requireTenantSession(["OWNER", "MANAGER"]);

  const restaurant = await db.restaurant.findUnique({
    where: { id: session.restaurantId },
    select: { name: true, plan: true },
  });

  if (!restaurant) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Subscription Plans &amp; Billing</h1>
        <p className="text-sm text-slate-500">
          Choose the DineLoop OS plan that fits your restaurant. Features unlock immediately.
        </p>
      </div>
      <BillingPanel
        currentPlan={restaurant.plan}
        isOwner={session.role === "OWNER"}
        restaurantName={restaurant.name}
      />
    </main>
  );
}
