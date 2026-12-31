"use client";

import { useEffect, useState } from "react";
import { Gift, CheckCircle2, Sparkles } from "lucide-react";
import { isLikelyFakeIndianPhone, normalizeIndianPhoneE164 } from "@/lib/phone";

interface OptInCardProps {
  restaurantSlug: string;
  restaurantName: string;
  tableToken?: string;
}

interface CouponResult {
  code: string;
  discountLabel: string;
  expiresAt: string;
  redeemed: boolean;
}

export function OptInCard({ restaurantSlug, restaurantName, tableToken }: OptInCardProps) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [dob, setDob] = useState("");
  const [optedIn, setOptedIn] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [coupon, setCoupon] = useState<CouponResult | null>(null);
  const [alreadyClaimed, setAlreadyClaimed] = useState(false);

  const storageKey = `dineloop_wlcm_${restaurantSlug}`;

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return;
      const saved = JSON.parse(raw) as CouponResult;
      if (saved?.code && saved?.discountLabel) {
        setCoupon(saved);
        setAlreadyClaimed(true);
        window.dispatchEvent(
          new CustomEvent("dineloop:coupon", {
            detail: { code: saved.code, redeemed: Boolean(saved.redeemed) },
          }),
        );
      }
    } catch {
      // Ignore storage errors
    }
  }, [storageKey]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const normalized = normalizeIndianPhoneE164(phone);
    if (!normalized || isLikelyFakeIndianPhone(normalized)) {
      setError("Enter a real 10-digit Indian WhatsApp number (starts with 6–9)");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/public/opt-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug,
          tableToken,
          name,
          phone,
          email: email.trim() || undefined,
          dob: dob || undefined,
          optedIn,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const phoneErr = data.details?.phone?.[0];
        const nameErr = data.details?.name?.[0];
        const dobErr = data.details?.dob?.[0];
        setError(phoneErr || nameErr || dobErr || data.error || "Could not claim offer. Please check your details.");
        return;
      }

      setCoupon(data.welcomeCoupon);
      setAlreadyClaimed(Boolean(data.alreadyClaimed));
      try {
        localStorage.setItem(storageKey, JSON.stringify(data.welcomeCoupon));
      } catch {
        // Ignore storage errors
      }
      if (data.welcomeCoupon?.code) {
        window.dispatchEvent(
          new CustomEvent("dineloop:coupon", {
            detail: {
              code: data.welcomeCoupon.code,
              redeemed: Boolean(data.welcomeCoupon.redeemed),
            },
          }),
        );
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  if (coupon) {
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 shadow-sm">
        <div className="flex items-center gap-2 text-emerald-800">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <h3 className="font-semibold">
            {alreadyClaimed ? "Your Welcome Coupon (1 per guest)" : "Your Welcome Treat is Unlocked!"}
          </h3>
        </div>
        <p className="mt-1 text-sm text-emerald-700">
          Show this code at the billing counter of <strong>{restaurantName}</strong>:
        </p>
        <div className="mt-4 flex items-center justify-between rounded-xl border border-dashed border-emerald-400 bg-white px-4 py-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
              {coupon.discountLabel}
            </p>
            <p className="font-mono text-xl font-bold tracking-wider text-slate-900">
              {coupon.code}
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
            {coupon.redeemed ? "Redeemed" : "Active"}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full min-w-0 rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-50/80 via-white to-amber-50/40 p-4 shadow-xs sm:p-5">
      <div className="flex items-center gap-2 text-emerald-950">
        <Gift className="h-5 w-5 shrink-0 text-amber-600" />
        <h2 className="text-base font-bold">Unlock 10% OFF + Birthday Treats</h2>
      </div>
      <p className="mt-1 text-xs text-slate-600">
        Enter your WhatsApp number to get an instant welcome coupon and a free surprise on your birthday.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div className="min-w-0">
          <label className="block text-xs font-medium text-slate-700">Your Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Aarav"
            className="mt-1 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-emerald-700 sm:text-sm"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label className="block text-xs font-medium text-slate-700">WhatsApp Number</label>
            <input
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="mt-1 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-emerald-700 sm:text-sm"
            />
          </div>

          <div className="min-w-0">
            <label className="block text-xs font-medium text-slate-700">
              Birthday <span className="text-slate-400">(for free treat)</span>
            </label>
            <input
              type="date"
              value={dob}
              onChange={(e) => setDob(e.target.value)}
              className="mt-1 w-full min-w-0 appearance-none rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-emerald-700 sm:text-sm"
            />
          </div>
        </div>

        <div className="min-w-0">
          <label className="block text-xs font-medium text-slate-700">
            Email <span className="text-slate-400">(optional, for offer copy)</span>
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="aarav@example.com"
            className="mt-1 w-full min-w-0 rounded-xl border border-slate-300 bg-white px-3 py-2 text-base outline-none focus:border-emerald-700 sm:text-sm"
          />
        </div>

        <label className="flex items-start gap-2 text-xs text-slate-600">
          <input
            type="checkbox"
            checked={optedIn}
            onChange={(e) => setOptedIn(e.target.checked)}
            required
            className="mt-0.5 rounded border-slate-300 text-emerald-800 focus:ring-emerald-700"
          />
          <span>I agree to receive offers and birthday wishes on WhatsApp from {restaurantName}.</span>
        </label>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={loading}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-900 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:opacity-60"
        >
          <Sparkles className="h-4 w-4 text-amber-400" />
          {loading ? "Unlocking..." : "Claim Welcome Coupon"}
        </button>
      </form>
    </div>
  );
}
