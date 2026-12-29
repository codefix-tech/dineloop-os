"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Script from "next/script";
import { Check, Crown, Sparkles, MessageCircle, CreditCard } from "lucide-react";
import { PLAN_LIST, type SubscriptionPlanId } from "@/lib/plans";

interface RazorpaySuccessResponse {
  razorpay_payment_id: string;
  razorpay_order_id: string;
  razorpay_signature: string;
}

interface RazorpayFailedResponse {
  error?: { description?: string; reason?: string };
}

interface RazorpayInstance {
  open(): void;
  on(event: "payment.failed", handler: (res: RazorpayFailedResponse) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const RAZORPAY_SCRIPT_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function ensureRazorpayLoaded(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);

  return new Promise((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${RAZORPAY_SCRIPT_SRC}"]`,
    );
    if (existing) {
      const check = window.setInterval(() => {
        if (window.Razorpay) {
          window.clearInterval(check);
          resolve(true);
        }
      }, 100);
      window.setTimeout(() => {
        window.clearInterval(check);
        resolve(Boolean(window.Razorpay));
      }, 6000);
      return;
    }

    const script = document.createElement("script");
    script.src = RAZORPAY_SCRIPT_SRC;
    script.async = true;
    script.onload = () => resolve(Boolean(window.Razorpay));
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function BillingPanel({
  currentPlan: initialPlan,
  isOwner,
  restaurantName,
  razorpayKeyId,
  autoCheckoutPlan,
  subscriptionPending = false,
}: {
  currentPlan: SubscriptionPlanId;
  isOwner: boolean;
  restaurantName: string;
  razorpayKeyId?: string;
  autoCheckoutPlan?: SubscriptionPlanId;
  subscriptionPending?: boolean;
}) {
  const router = useRouter();
  const [currentPlan, setCurrentPlan] = useState<SubscriptionPlanId>(initialPlan);
  const [billingCycle, setBillingCycle] = useState<"MONTHLY" | "YEARLY">("MONTHLY");
  const [updatingId, setUpdatingId] = useState<SubscriptionPlanId | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const autoTriggeredRef = useRef(false);

  const effectiveKeyId = razorpayKeyId || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";

  const payWithRazorpay = useCallback(
    async (planId: SubscriptionPlanId, amountRupees: number) => {
      if (!effectiveKeyId) {
        setError("Razorpay public key is not configured yet.");
        return;
      }

      setError(null);
      setMessage(null);
      setUpdatingId(planId);

      const loaded = await ensureRazorpayLoaded();
      if (!loaded || !window.Razorpay) {
        setUpdatingId(null);
        setError("Could not load Razorpay Checkout. Check your internet connection or ad-blocker.");
        return;
      }

      try {
        const amountPaise = Math.round(amountRupees * 100);
        const orderRes = await fetch("/api/create-order", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            amount: amountPaise,
            currency: "INR",
            plan: planId,
          }),
        });
        const orderData = (await orderRes.json()) as {
          order_id?: string;
          amount?: number;
          currency?: string;
          error?: string;
        };

        if (!orderRes.ok || !orderData.order_id) {
          setError(orderData.error || "Could not start Razorpay checkout.");
          setUpdatingId(null);
          return;
        }

        const planName = PLAN_LIST.find((p) => p.id === planId)?.name ?? planId;

        const rzp = new window.Razorpay({
          key: effectiveKeyId,
          amount: orderData.amount,
          currency: orderData.currency ?? "INR",
          name: "DineLoop OS",
          description: `${planName} (${billingCycle === "MONTHLY" ? "Monthly" : "Yearly"})`,
          order_id: orderData.order_id,
          theme: { color: "#064e3b" },
          config: {
            display: {
              blocks: {
                upi_apps: {
                  name: "Pay using UPI App (PhonePe / GPay / Paytm)",
                  instruments: [{ method: "upi", flows: ["intent"] }],
                },
                other: {
                  name: "UPI ID, QR, Cards & Netbanking",
                  instruments: [
                    { method: "upi", flows: ["collect", "qr"] },
                    { method: "card" },
                    { method: "netbanking" },
                  ],
                },
              },
              sequence: ["block.upi_apps", "block.other"],
              preferences: {
                show_default_blocks: false,
              },
            },
          },
          modal: {
            ondismiss: () => {
              setUpdatingId(null);
              setError("Payment cancelled. Click the Pay button anytime to retry.");
            },
          },
          handler: async (response: RazorpaySuccessResponse) => {
            try {
              const verifyRes = await fetch("/api/verify-payment", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  razorpay_order_id: response.razorpay_order_id,
                  razorpay_payment_id: response.razorpay_payment_id,
                  razorpay_signature: response.razorpay_signature,
                  plan: planId,
                }),
              });
              const verifyData = (await verifyRes.json()) as { ok?: boolean; error?: string };
              if (!verifyRes.ok || !verifyData.ok) {
                setError(verifyData.error || "Payment verification failed.");
                return;
              }
              setCurrentPlan(planId);
              setMessage(
                `Payment verified (${response.razorpay_payment_id})! ${planName} is now active.`,
              );
              if (subscriptionPending) {
                router.push(planId === "RETENTION" ? "/dashboard/campaigns" : "/dashboard");
              }
              router.refresh();
            } catch {
              setError("Network error while verifying payment.");
            } finally {
              setUpdatingId(null);
            }
          },
        });

        rzp.on("payment.failed", (res: RazorpayFailedResponse) => {
          setUpdatingId(null);
          setError(res.error?.description || "Payment failed. Please try another method.");
        });

        rzp.open();
      } catch {
        setUpdatingId(null);
        setError("Network error while initiating payment.");
      }
    },
    [billingCycle, effectiveKeyId, router, subscriptionPending],
  );

  // Automatically open Razorpay modal when redirected from /register?plan=RETENTION
  useEffect(() => {
    if (!autoCheckoutPlan || autoTriggeredRef.current || !isOwner) return;
    const plan = PLAN_LIST.find((p) => p.id === autoCheckoutPlan);
    const amount = plan?.monthlyPriceInr;
    if (!amount || amount <= 0 || !effectiveKeyId) return;
    autoTriggeredRef.current = true;
    void payWithRazorpay(autoCheckoutPlan, amount);
  }, [autoCheckoutPlan, effectiveKeyId, isOwner, payWithRazorpay]);

  async function selectPlan(planId: SubscriptionPlanId) {
    if (!isOwner) return;
    const plan = PLAN_LIST.find((p) => p.id === planId);
    const amountRupees =
      billingCycle === "MONTHLY" ? plan?.monthlyPriceInr : plan?.yearlyPriceInr;

    if (amountRupees && amountRupees > 0 && effectiveKeyId) {
      await payWithRazorpay(planId, amountRupees);
      return;
    }

    if (planId === currentPlan) return;

    setError(null);
    setMessage(null);
    setUpdatingId(planId);
    try {
      const res = await fetch("/api/dashboard/billing/plan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planId }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Could not switch plan");
        return;
      }
      setCurrentPlan(planId);
      setMessage(`Plan updated to ${plan?.name ?? planId}.`);
      router.refresh();
    } catch {
      setError("Network error while updating plan");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="space-y-6">
      <Script src={RAZORPAY_SCRIPT_SRC} strategy="afterInteractive" />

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
              billingCycle === "YEARLY" ? "bg-white text-emerald-900 shadow-2xs" : "text-slate-500"
            }`}
          >
            Yearly <span className="text-emerald-600">(Save 17%)</span>
          </button>
        </div>
      </div>

      {autoCheckoutPlan && !message && (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-950">
          Account created! Complete your Razorpay payment below to activate your{" "}
          <strong>{PLAN_LIST.find((p) => p.id === autoCheckoutPlan)?.name}</strong> subscription.
        </p>
      )}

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
          const canPayOnline = Boolean(price !== null && effectiveKeyId);

          return (
            <div
              key={plan.id}
              className={`relative flex flex-col justify-between rounded-3xl border p-6 transition ${
                isCurrent
                  ? "border-emerald-400 bg-emerald-50/40 ring-2 ring-emerald-200"
                  : isPopular
                    ? "border-emerald-300 bg-white shadow-lg shadow-emerald-900/10"
                    : "border-slate-200 bg-white shadow-xs"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-lg font-extrabold text-slate-900">{plan.name}</h2>
                  {isCurrent && !subscriptionPending ? (
                    <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Active
                    </span>
                  ) : isCurrent && subscriptionPending ? (
                    <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-bold uppercase text-white">
                      Payment Pending
                    </span>
                  ) : plan.badge ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-bold text-emerald-900">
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
                    href={`mailto:dineloop.store@gmail.com?subject=${encodeURIComponent(`Custom Plan Inquiry - ${restaurantName}`)}`}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-900 py-2.5 text-xs font-bold text-white hover:bg-slate-800"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Contact Sales for Custom Quote
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled={
                      !isOwner ||
                      plan.comingSoon ||
                      (isCurrent && !canPayOnline) ||
                      updatingId === plan.id
                    }
                    onClick={() => void selectPlan(plan.id)}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${
                      isCurrent && !canPayOnline
                        ? "bg-emerald-600 text-white"
                        : isPopular
                          ? "bg-gradient-to-r from-emerald-900 to-emerald-800 text-white shadow-md hover:opacity-95"
                          : "bg-emerald-800 text-white shadow-sm hover:bg-emerald-900"
                    }`}
                  >
                    {canPayOnline && <CreditCard className="h-3.5 w-3.5" />}
                    {plan.comingSoon
                      ? "Coming Soon"
                      : updatingId === plan.id
                        ? "Opening Checkout..."
                        : !isOwner
                          ? "Owner Only"
                          : canPayOnline && price !== null
                            ? isCurrent
                              ? `Pay / Renew ₹${price.toLocaleString("en-IN")} with Razorpay`
                              : `Pay ₹${price.toLocaleString("en-IN")} with Razorpay`
                            : isCurrent
                              ? "Current Plan"
                              : plan.ctaLabel}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs text-slate-500">
        Payments are secured via Razorpay Standard Checkout (UPI, Cards, Netbanking). All prices exclude applicable GST.
      </p>
    </div>
  );
}
