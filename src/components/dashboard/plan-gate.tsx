import Link from "next/link";
import { Lock, ArrowRight, Sparkles } from "lucide-react";
import { PLANS_BY_ID, type SubscriptionPlanId } from "@/lib/plans";

export function PlanGate({
  featureName,
  currentPlan,
  requiredPlan = "FULL_POS",
}: {
  featureName: string;
  currentPlan: SubscriptionPlanId;
  requiredPlan?: SubscriptionPlanId;
}) {
  const target = PLANS_BY_ID[requiredPlan];
  const current = PLANS_BY_ID[currentPlan];

  return (
    <main className="mx-auto flex max-w-2xl flex-col items-center justify-center px-6 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 shadow-xs">
        <Lock className="h-7 w-7" />
      </div>
      <span className="mt-4 inline-flex items-center gap-1 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
        <Sparkles className="h-3.5 w-3.5" />
        Upgrade Required
      </span>
      <h1 className="mt-3 text-2xl font-extrabold text-slate-900">
        {featureName} is locked on your current plan
      </h1>
      <p className="mt-2 max-w-md text-sm text-slate-600">
        You are currently on the <strong>{current.name}</strong> plan. Upgrade to{" "}
        <strong>{target.name}</strong>
        {target.monthlyPriceInr ? ` (₹${target.monthlyPriceInr.toLocaleString("en-IN")}/month)` : ""} to
        unlock {featureName} and all full restaurant operations.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/dashboard/billing"
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:opacity-95"
        >
          View Plans &amp; Upgrade
          <ArrowRight className="h-4 w-4" />
        </Link>
        <Link
          href="/dashboard/campaigns"
          className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
        >
          Back to Campaigns
        </Link>
      </div>
    </main>
  );
}
