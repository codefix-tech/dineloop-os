import Link from "next/link";
import { Check, Sparkles, MessageCircle } from "lucide-react";
import { PLAN_LIST } from "@/lib/plans";

export function PricingSection() {
  return (
    <section id="pricing" className="relative z-10 py-16">
      <div className="mx-auto max-w-6xl px-6">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200/80 bg-emerald-50/90 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-emerald-900">
            Simple Pricing
          </span>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Plans built for every restaurant
          </h2>
          <p className="mt-2 text-sm text-slate-600">
            Start with Customer Retention, upgrade to Full Restaurant OS anytime, or go Custom for multi-outlet chains.
          </p>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          {PLAN_LIST.map((plan) => {
            const isPopular = plan.id === "FULL_POS";
            return (
              <div
                key={plan.id}
                className={`flex flex-col justify-between rounded-3xl border p-6 transition ${
                  isPopular
                    ? "border-emerald-300 bg-white shadow-xl shadow-emerald-900/10 ring-1 ring-emerald-200"
                    : "border-white/90 bg-white/92 shadow-sm"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-extrabold text-slate-900">{plan.name}</h3>
                    {plan.badge && (
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                          isPopular
                            ? "bg-emerald-800 text-white"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {isPopular && <Sparkles className="h-3 w-3" />}
                        {plan.badge}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs text-slate-500">{plan.tagline}</p>

                  <div className="mt-5 border-b border-slate-100 pb-4">
                    {plan.monthlyPriceInr !== null ? (
                      <div className="flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold text-slate-900">
                          ₹{plan.monthlyPriceInr.toLocaleString("en-IN")}
                        </span>
                        <span className="text-xs font-semibold text-slate-500">/ month</span>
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
                      href="mailto:dineloop.store@gmail.com?subject=Custom%20Enterprise%20Plan%20Inquiry"
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                    >
                      <MessageCircle className="h-4 w-4" />
                      Contact Sales
                    </a>
                  ) : plan.comingSoon ? (
                    <Link
                      href={`/register?plan=${plan.id}`}
                      className="block w-full rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 py-2.5 text-center text-xs font-bold text-white shadow-md hover:opacity-95"
                    >
                      Join Early Access
                    </Link>
                  ) : (
                    <Link
                      href={`/register?plan=${plan.id}`}
                      className={`block w-full rounded-xl py-2.5 text-center text-xs font-bold transition ${
                        isPopular
                          ? "bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md hover:opacity-95"
                          : "border border-slate-300 bg-white text-slate-900 hover:bg-slate-50"
                      }`}
                    >
                      {plan.ctaLabel}
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
