"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { UtensilsCrossed, ArrowLeft, CheckCircle2, Mail, Crown } from "lucide-react";
import { normalizeIndianPhoneE164 } from "@/lib/phone";
import { isValidEmail, isValidGstin } from "@/lib/validators/common";
import { PLAN_LIST, type SubscriptionPlanId } from "@/lib/plans";

interface OtpState {
  sent: boolean;
  verified: boolean;
  code: string;
  loading: boolean;
  message: string | null;
  error: string | null;
}

const INITIAL_OTP: OtpState = {
  sent: false,
  verified: false,
  code: "",
  loading: false,
  message: null,
  error: null,
};

export function RegisterForm({
  initialPlan = "FULL_POS",
}: {
  initialPlan?: SubscriptionPlanId;
}) {
  const router = useRouter();
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlanId>(initialPlan);
  const [restaurantName, setRestaurantName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [gstNumber, setGstNumber] = useState("");
  const [emailOtp, setEmailOtp] = useState<OtpState>(INITIAL_OTP);
  const [phoneOtp, setPhoneOtp] = useState<OtpState>(INITIAL_OTP);
  const [awaitingEmailStep, setAwaitingEmailStep] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function completeRegistration() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantName,
          ownerName,
          email,
          password,
          phone: phone || undefined,
          address: address || undefined,
          gstNumber: gstNumber || undefined,
          plan: selectedPlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create restaurant account");
        setAwaitingEmailStep(false);
        return;
      }
      if (selectedPlan === "RETENTION") {
        router.push("/dashboard/billing?checkout=RETENTION");
      } else {
        router.push("/dashboard/menu");
      }
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function sendOtp(channel: "EMAIL" | "PHONE"): Promise<"sent" | "mock" | "error"> {
    const target = channel === "EMAIL" ? email : phone;
    const setOtp = channel === "EMAIL" ? setEmailOtp : setPhoneOtp;

    if (channel === "EMAIL" && !isValidEmail(target)) {
      setOtp({ ...INITIAL_OTP, error: "Enter a valid email first." });
      return "error";
    }
    if (channel === "PHONE" && !normalizeIndianPhoneE164(target)) {
      setOtp({ ...INITIAL_OTP, error: "Enter a valid 10-digit Indian mobile first." });
      return "error";
    }

    setOtp((prev) => ({ ...prev, loading: true, error: null, message: null }));
    try {
      const res = await fetch("/api/auth/verify/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, target }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtp((prev) => ({ ...prev, loading: false, error: data.error || "Failed to send OTP" }));
        return "error";
      }
      if (data.delivery === "mock") {
        const deliveryNote = data.devCode
          ? `Dev OTP: ${data.devCode}`
          : "Email OTP provider not configured yet.";
        setOtp((prev) => ({
          ...prev,
          loading: false,
          sent: Boolean(data.devCode),
          message: deliveryNote,
        }));
        return "mock";
      }
      setOtp((prev) => ({
        ...prev,
        loading: false,
        sent: true,
        message: `6-digit OTP sent to ${data.target}`,
      }));
      return "sent";
    } catch {
      setOtp((prev) => ({ ...prev, loading: false, error: "Network error sending OTP." }));
      return "error";
    }
  }

  async function checkOtp(channel: "EMAIL" | "PHONE", autoFinish = false) {
    const target = channel === "EMAIL" ? email : phone;
    const otp = channel === "EMAIL" ? emailOtp : phoneOtp;
    const setOtp = channel === "EMAIL" ? setEmailOtp : setPhoneOtp;

    if (!/^\d{6}$/.test(otp.code.trim())) {
      setOtp((prev) => ({ ...prev, error: "Enter the 6-digit code." }));
      return;
    }

    setOtp((prev) => ({ ...prev, loading: true, error: null }));
    try {
      const res = await fetch("/api/auth/verify/check", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ channel, target, code: otp.code.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtp((prev) => ({ ...prev, loading: false, error: data.error || "Invalid code" }));
        return;
      }
      setOtp((prev) => ({
        ...prev,
        loading: false,
        verified: true,
        message: "Verified successfully",
      }));
      if (autoFinish) {
        await completeRegistration();
      }
    } catch {
      setOtp((prev) => ({ ...prev, loading: false, error: "Network error verifying OTP." }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isValidEmail(email)) {
      setError("Enter a valid email address (e.g. owner@restaurant.in)");
      return;
    }
    if (phone.trim() && !normalizeIndianPhoneE164(phone)) {
      setError("Enter a valid 10-digit Indian mobile number (starts with 6–9)");
      return;
    }
    if (!isValidGstin(gstNumber)) {
      setError("Enter a valid 15-character GSTIN (e.g. 22AAAAA0000A1Z5)");
      return;
    }

    if (!emailOtp.verified) {
      setLoading(true);
      const outcome = await sendOtp("EMAIL");
      setLoading(false);

      if (outcome === "error") {
        setError("Could not send verification email. Please check your email address.");
        return;
      }
      if (outcome === "sent") {
        setAwaitingEmailStep(true);
        return;
      }
    }

    await completeRegistration();
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 px-4 py-10 sm:px-6">
      <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-900/5 sm:p-8">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-emerald-800"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Home
        </Link>

        <div className="mt-5 flex items-center gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-900 to-emerald-800 text-white">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-900">
              {awaitingEmailStep ? "Verify Your Email" : "Register Your Restaurant"}
            </h1>
            <p className="text-xs text-slate-500">
              {awaitingEmailStep
                ? `We sent a 6-digit code to ${email.trim().toLowerCase()}`
                : "Create your isolated DineLoop OS workspace in 30 seconds."}
            </p>
          </div>
        </div>

        {awaitingEmailStep ? (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/70 p-4 text-center">
              <Mail className="mx-auto h-7 w-7 text-emerald-800" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Enter the 6-digit OTP from your inbox to finish creating <strong>{restaurantName}</strong>.
              </p>
            </div>

            <input
              type="text"
              maxLength={6}
              inputMode="numeric"
              autoFocus
              value={emailOtp.code}
              onChange={(e) =>
                setEmailOtp((p) => ({ ...p, code: e.target.value.replace(/\D/g, ""), error: null }))
              }
              placeholder="000000"
              className="w-full rounded-2xl border border-slate-300 px-4 py-3.5 text-center font-mono text-2xl font-bold tracking-[0.4em] outline-none focus:border-emerald-700"
            />

            {emailOtp.error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {emailOtp.error}
              </p>
            )}
            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="button"
              disabled={emailOtp.loading || loading}
              onClick={() => void checkOtp("EMAIL", true)}
              className="w-full rounded-xl bg-emerald-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {emailOtp.loading || loading ? "Verifying & Creating..." : "Verify Code & Create Account"}
            </button>

            <div className="flex items-center justify-between text-xs">
              <button
                type="button"
                onClick={() => {
                  setAwaitingEmailStep(false);
                  setEmailOtp(INITIAL_OTP);
                }}
                className="font-semibold text-slate-500 hover:text-slate-800"
              >
                ← Change email / details
              </button>
              <button
                type="button"
                disabled={emailOtp.loading}
                onClick={() => void sendOtp("EMAIL")}
                className="font-bold text-emerald-800 hover:underline disabled:opacity-60"
              >
                Resend OTP
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            {/* Plan Selector */}
            <div className="rounded-2xl border border-emerald-100 bg-emerald-50/50 p-3.5">
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-1.5 text-xs font-bold text-emerald-950">
                  <Crown className="h-3.5 w-3.5 text-amber-500" />
                  Selected Subscription Plan
                </label>
                <span className="text-[11px] font-semibold text-emerald-900">
                  Change anytime in Billing
                </span>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
                {PLAN_LIST.map((p) => {
                  const active = selectedPlan === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setSelectedPlan(p.id)}
                      className={`rounded-xl border px-2.5 py-2 text-left transition ${
                        active
                          ? "border-emerald-800 bg-emerald-800 text-white shadow-xs"
                          : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300"
                      }`}
                    >
                      <p className="truncate text-[11px] font-bold">{p.name}</p>
                      <p
                        className={`text-[10px] font-semibold ${
                          active ? "text-emerald-100" : "text-slate-500"
                        }`}
                      >
                        {p.monthlyPriceInr !== null
                          ? `₹${p.monthlyPriceInr}/mo`
                          : p.priceLabel ?? "Custom"}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Cafe / Restaurant Name</label>
                <input
                  type="text"
                  required
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  placeholder="e.g. Spice Garden Cafe"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">Owner Full Name</label>
                <input
                  type="text"
                  required
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  placeholder="e.g. Rohan Mehta"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">Work Email</label>
                {emailOtp.verified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                  </span>
                )}
              </div>
              <input
                type="email"
                required
                value={email}
                disabled={emailOtp.verified}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (emailOtp.sent) setEmailOtp(INITIAL_OTP);
                }}
                placeholder="owner@spicegarden.in"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
              {emailOtp.error && (
                <p className="mt-1.5 text-[11px] font-medium text-red-600">{emailOtp.error}</p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-100 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Mobile Number <span className="font-normal text-slate-400">(optional)</span>
                </label>
                {phoneOtp.verified && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                  </span>
                )}
              </div>
              <div className="mt-1 flex gap-2">
                <input
                  type="tel"
                  value={phone}
                  disabled={phoneOtp.verified}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (phoneOtp.sent) setPhoneOtp(INITIAL_OTP);
                  }}
                  placeholder="9876543210"
                  className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
                />
                {!phoneOtp.verified && phone.trim().length > 0 && (
                  <button
                    type="button"
                    disabled={phoneOtp.loading}
                    onClick={() => void sendOtp("PHONE")}
                    className="shrink-0 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                  >
                    {phoneOtp.loading ? "..." : phoneOtp.sent ? "Resend" : "Verify OTP"}
                  </button>
                )}
              </div>
              {phoneOtp.sent && !phoneOtp.verified && (
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    maxLength={6}
                    value={phoneOtp.code}
                    onChange={(e) => setPhoneOtp((p) => ({ ...p, code: e.target.value.replace(/\D/g, "") }))}
                    placeholder="6-digit OTP"
                    className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 font-mono text-sm tracking-widest outline-none focus:border-emerald-500"
                  />
                  <button
                    type="button"
                    disabled={phoneOtp.loading}
                    onClick={() => void checkOtp("PHONE")}
                    className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    Confirm
                  </button>
                </div>
              )}
              {phoneOtp.message && (
                <p className="mt-1.5 text-[11px] font-medium text-emerald-700">{phoneOtp.message}</p>
              )}
              {phoneOtp.error && (
                <p className="mt-1.5 text-[11px] font-medium text-red-600">{phoneOtp.error}</p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  GSTIN <span className="font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  type="text"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                  placeholder="22AAAAA0000A1Z5"
                  className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-emerald-700"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Outlet Address <span className="font-normal text-slate-400">(optional)</span>
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Shop 4, Indiranagar, Bengaluru"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
              />
            </div>

            {error && (
              <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-emerald-800 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-900 disabled:opacity-60"
            >
              {loading ? "Sending Verification Code..." : "Create Restaurant & Verify Email"}
            </button>
          </form>
        )}

        <p className="mt-5 text-center text-xs text-slate-500">
          Already registered?{" "}
          <Link href="/login" className="font-bold text-emerald-800 hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </main>
  );
}
