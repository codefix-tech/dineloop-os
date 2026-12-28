"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Crown, Sparkles, MessageCircle } from "lucide-react";
import { PLAN_LIST, type SubscriptionPlanId } from "@/lib/plans";

export function BillingPanel({
  currentPlan: initialPlan,
  isOwner,
  restaurantName,
}: {
  currentPlan: SubscriptionPlanId;
  isOwner: boolean;
  restaurantName: string;
}) {
  const router = useRouter();
  const [currentPlan, setCurrentPlan] = useState<SubscriptionPlanId>(initialPlan);
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [updatingId, setUpdatingId] = useState<SubscriptionPlanId | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function selectPlan(planId: SubscriptionPlanId) {
    if (!isOwner || planId === currentPlan) return;
    setError(null);
    setMessage(null);
    setUpdatingId(planId);
    try {
      const res = await fetch("/api/dashboard/billing/plan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not switch plan");
        return;
      }
      setCurrentPlan(planId);
      setMessage(`Plan updated to ${PLAN_LIST.find((p) => p.id === planId)?.name}.`);
      router.refresh();
    } catch {
      setError("Network error while updating plan");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Active Subscription • {restaurantName}
          </p>
          <p className="mt-1 flex items-center gap-2 text-lg font-extrabold text-slate-900">
            <Crown className="h-5 w-5 text-amber-500" />
            {PLAN_LIST.find((p) => p.id === currentPlan)?.name}
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-bold">
          <button
            type="button"
            onClick={() => setBillingCycle("MONTHLY")}
            className={`rounded-lg px-3.5 py-1.5 transition ${
              billingCycle === "MONTHLY" ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
            }`}
          >
            Monthly
          </button>
          <button
            type="button"
            onClick={() => setBillingCycle("YEARLY")}
            className={`rounded-lg px-3.5 py-1.5 transition ${
              billingCycle === "YEARLY" ? "bg-white text-indigo-700 shadow-2xs" : "text-slate-500"
            }`}
          >
            Yearly <span className="text-emerald-600">(Save 17%)</span>
          </button>
        </div>
      </div>

      {message && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-800">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-medium text-red-700">
          {error}
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-3">
        {PLAN_LIST.map((plan) => {
          const isCurrent = plan.id === currentPlan;
          const isPopular = plan.id === "FULL_POS";
          const price =
            billingCycle === "MONTHLY" ? plan.monthlyPriceInr : plan.yearlyPriceInr;

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-3xl border p-6 transition ${
                isCurrent
                  ? "border-emerald-400 bg-emerald-50/40 ring-2 ring-emerald-200"
                  : isPopular
                    ? "border-indigo-300 bg-white shadow-lg shadow-indigo-500/10"
                    : "border-slate-200 bg-white shadow-xs"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900">{plan.name}</h2>
                  {isCurrent ? (
                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Active
                    </span>
                  ) : plan.badge ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[10px] font-bold text-indigo-700">
                      <Sparkles className="h-3 w-3" />
                      {plan.badge}
                    </span>
                  ) : null}
                </div>
                <p className="mt-1.5 text-xs text-slate-500">{plan.tagline}</p>

                <div className="mt-5 border-b border-slate-100 pb-4">
                  {price !== null ? (
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-extrabold text-slate-900">
                        ₹{price.toLocaleString("en-IN")}
                      </span>
                      <span className="text-xs font-semibold text-slate-500">
                        / {billingCycle === "MONTHLY" ? "month" : "year"}
                      </span>
                    </div>
                  ) : (
                    <div>
                      <span className="text-3xl font-extrabold text-slate-900">
                        {plan.priceLabel ?? "Custom"}
                      </span>
                      {plan.priceSublabel && (
                        <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                          {plan.priceSublabel}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <ul className="mt-4 space-y-2.5 text-xs text-slate-700">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6">
                {plan.id === "CUSTOM" ? (
                  <a
                    href={`mailto:hello@dineloop.store?subject=${encodeURIComponent(`Custom Plan Inquiry - ${restaurantName}`)}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Contact Sales for Custom Quote
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={!isOwner || isCurrent || updatingId === plan.id}
                    onClick={() => void selectPlan(plan.id)}
                    className={`w-full rounded-xl py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      isCurrent
                        ? "bg-emerald-600 text-white"
                        : isPopular
                          ? "bg-gradient-to-r from-indigo-600 to-violet-600 text-white shadow-md hover:opacity-95"
                          : "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                    }`}
                  >
                    {isCurrent
                      ? "Current Plan"
                      : updatingId === plan.id
                        ? "Updating..."
                        : isOwner
                          ? plan.ctaLabel
                          : "Owner Only"}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs text-slate-500">
        Your dashboard automatically unlocks or locks modules based on your active plan. All prices exclude applicable GST.
      </p>
    </div>
  );
}
