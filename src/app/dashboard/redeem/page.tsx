"use client";

import { useState } from "react";
import { TicketCheck, CheckCircle2, AlertCircle, Sparkles } from "lucide-react";

export default function RedeemCouponPage() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ type: "success" | "error"; text: string } | null>(null);

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    setStatus(null);
    setLoading(true);
    try {
      const res = await fetch("/api/dashboard/coupons/redeem", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus({ type: "error", text: data.error || "Redemption failed" });
        return;
      }
      setStatus({ type: "success", text: `Coupon ${data.code} redeemed successfully!` });
      setCode("");
    } catch {
      setStatus({ type: "error", text: "Network error. Please try again." });
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-lg px-6 py-12">
      <div className="relative overflow-hidden rounded-3xl border border-white/85 bg-white/85 p-8 shadow-xl shadow-slate-900/5 backdrop-blur-xl">
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-emerald-200/40 blur-2xl" />

        <div className="relative">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-900 to-emerald-800 text-white shadow-md shadow-emerald-500/25">
              <TicketCheck className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-xl font-extrabold text-slate-900">Counter Coupon Redeemer</h1>
              <p className="text-xs text-slate-500">Single-use atomic verification at billing.</p>
            </div>
          </div>

          <form onSubmit={handleRedeem} className="mt-6 space-y-4">
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Coupon Code
              </label>
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. WLCM-7X9K2M"
                className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3.5 text-center font-mono text-xl font-bold uppercase tracking-widest text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-900 to-emerald-800 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-500/25 transition hover:from-emerald-700 hover:to-emerald-700 disabled:opacity-60"
            >
              <Sparkles className="h-4 w-4" />
              {loading ? "Verifying..." : "Verify & Redeem Coupon"}
            </button>
          </form>

          {status && (
            <div
              className={`mt-5 flex items-center gap-2 rounded-2xl px-4 py-3 text-sm font-semibold ${
                status.type === "success"
                  ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
                  : "border border-rose-200 bg-rose-50 text-rose-700"
              }`}
            >
              {status.type === "success" ? (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="h-4 w-4 shrink-0" />
              )}
              <span>{status.text}</span>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
