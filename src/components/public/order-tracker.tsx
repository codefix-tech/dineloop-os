"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  ChefHat,
  PackageCheck,
  Bike,
  Home,
  Clock,
  Phone,
  MapPin,
  XCircle,
  RefreshCw,
  ArrowLeft,
  Star,
} from "lucide-react";
import { formatPaiseToInr } from "@/lib/currency";

type TrackingStatus =
  | "PENDING"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "SERVED"
  | "CANCELLED";

export interface TrackedOrder {
  id: string;
  invoiceNumber: string | null;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  status: TrackingStatus;
  paymentMethod: string;
  guestName: string;
  deliveryAddress: string | null;
  deliveryBoyName: string | null;
  deliveryBoyPhone: string | null;
  riderLat?: number | null;
  riderLng?: number | null;
  riderLocationUpdatedAt?: string | null;
  estimatedMinutes: number | null;
  feedbackRating?: number | null;
  feedbackComment?: string | null;
  subtotalPaise: number;
  taxPaise: number;
  discountPaise: number;
  totalPaise: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  items: Array<{
    id: string;
    name: string;
    quantity: number;
    unitPaise: number;
  }>;
  restaurant: {
    name: string;
    slug: string;
    phone: string | null;
    address: string | null;
    googleReviewUrl?: string | null;
  };
}

interface StepDef {
  key: TrackingStatus;
  label: string;
  sub: string;
  icon: typeof CheckCircle2;
}

const DELIVERY_STEPS: StepDef[] = [
  {
    key: "PENDING",
    label: "Order Confirmed",
    sub: "Restaurant has received your order",
    icon: CheckCircle2,
  },
  {
    key: "PREPARING",
    label: "Preparing in Kitchen",
    sub: "Chefs are freshly cooking your dishes",
    icon: ChefHat,
  },
  {
    key: "READY",
    label: "Packed & Ready",
    sub: "Food is packed and waiting for pickup",
    icon: PackageCheck,
  },
  {
    key: "OUT_FOR_DELIVERY",
    label: "Out for Delivery",
    sub: "Your rider is on the way to you",
    icon: Bike,
  },
  {
    key: "DELIVERED",
    label: "Delivered",
    sub: "Enjoy your meal!",
    icon: Home,
  },
];

const DINE_TAKEAWAY_STEPS: StepDef[] = [
  {
    key: "PENDING",
    label: "Order Confirmed",
    sub: "Sent to the kitchen",
    icon: CheckCircle2,
  },
  {
    key: "PREPARING",
    label: "Preparing in Kitchen",
    sub: "Freshly cooking your order",
    icon: ChefHat,
  },
  {
    key: "READY",
    label: "Ready",
    sub: "Ready to serve / pick up",
    icon: PackageCheck,
  },
  {
    key: "SERVED",
    label: "Completed",
    sub: "Thank you for dining with us!",
    icon: Home,
  },
];

const HEADLINE_BY_STATUS: Record<TrackingStatus, string> = {
  PENDING: "Order received!",
  PREPARING: "Cooking your order",
  READY: "Order is packed & ready",
  OUT_FOR_DELIVERY: "On the way to you",
  DELIVERED: "Order delivered",
  SERVED: "Order completed",
  CANCELLED: "Order cancelled",
};

function getStepIndex(status: TrackingStatus, steps: StepDef[]): number {
  if (status === "CANCELLED") return -1;
  const idx = steps.findIndex((s) => s.key === status);
  if (idx !== -1) return idx;
  if (status === "SERVED" || status === "DELIVERED") return steps.length - 1;
  return 0;
}

export function OrderTracker({ initialOrder }: { initialOrder: TrackedOrder }) {
  const [order, setOrder] = useState<TrackedOrder>(initialOrder);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [refreshing, setRefreshing] = useState(false);
  const [rating, setRating] = useState<number>(initialOrder.feedbackRating ?? 5);
  const [comment, setComment] = useState<string>(initialOrder.feedbackComment ?? "");
  const [feedbackSaved, setFeedbackSaved] = useState<boolean>(
    Boolean(initialOrder.feedbackRating),
  );
  const [savingFeedback, setSavingFeedback] = useState(false);

  async function submitFeedback(e: React.FormEvent) {
    e.preventDefault();
    setSavingFeedback(true);
    try {
      const res = await fetch(`/api/public/track/${encodeURIComponent(order.id)}/feedback`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      if (res.ok) {
        setFeedbackSaved(true);
      }
    } finally {
      setSavingFeedback(false);
    }
  }

  const isTerminal =
    order.status === "DELIVERED" ||
    order.status === "SERVED" ||
    order.status === "CANCELLED";

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch(`/api/public/track/${encodeURIComponent(order.id)}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data = (await res.json()) as { order: TrackedOrder };
        setOrder(data.order);
        setNowMs(Date.now());
      }
    } finally {
      setRefreshing(false);
    }
  }, [order.id]);

  useEffect(() => {
    if (isTerminal) return;
    const poll = setInterval(() => void refresh(), 5000);
    const tick = setInterval(() => setNowMs(Date.now()), 15_000);
    return () => {
      clearInterval(poll);
      clearInterval(tick);
    };
  }, [isTerminal, refresh]);

  const steps = order.orderType === "DELIVERY" ? DELIVERY_STEPS : DINE_TAKEAWAY_STEPS;
  const currentIdx = getStepIndex(order.status, steps);
  const progressPct =
    currentIdx <= 0 ? 10 : Math.min(100, Math.round(((currentIdx + 1) / steps.length) * 100));

  const etaMinutesTotal = order.estimatedMinutes ?? (order.orderType === "DELIVERY" ? 35 : 20);
  const elapsedMinutes = Math.max(
    0,
    Math.floor((nowMs - new Date(order.createdAt).getTime()) / 60_000),
  );
  const remainingMinutes = Math.max(1, etaMinutesTotal - elapsedMinutes);

  return (
    <main className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-emerald-50/40 px-4 py-6">
      <div className="mx-auto max-w-md space-y-4">
        <div className="flex items-center justify-between">
          <Link
            href={`/r/${order.restaurant.slug}`}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            {order.restaurant.name}
          </Link>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-3 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
          >
            <RefreshCw className={`h-3 w-3 ${refreshing ? "animate-spin" : ""}`} />
            Live
          </button>
        </div>

        {/* Hero Status Card */}
        <section
          className={`overflow-hidden rounded-3xl p-5 text-white shadow-lg ${
            order.status === "CANCELLED"
              ? "bg-gradient-to-br from-rose-600 to-red-700"
              : order.status === "DELIVERED" || order.status === "SERVED"
                ? "bg-gradient-to-br from-emerald-600 to-teal-700"
                : "bg-gradient-to-br from-emerald-800 via-emerald-600 to-emerald-900"
          }`}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-white/80">
                {order.orderType.replace("_", " ")} • {order.invoiceNumber ?? "LIVE ORDER"}
              </p>
              <h1 className="mt-1 text-2xl font-extrabold tracking-tight">
                {HEADLINE_BY_STATUS[order.status]}
              </h1>
              <p className="mt-1 text-xs text-white/85">
                Hi {order.guestName}, tracking updates automatically every 5s.
              </p>
            </div>
            {order.status === "CANCELLED" ? (
              <XCircle className="h-10 w-10 shrink-0 text-white/90" />
            ) : order.status === "OUT_FOR_DELIVERY" ? (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Bike className="h-7 w-7 animate-pulse text-white" />
              </div>
            ) : (
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                <Clock className="h-6 w-6 text-white" />
              </div>
            )}
          </div>

          {!isTerminal && (
            <div className="mt-4 rounded-2xl bg-white/15 p-3 backdrop-blur-xs">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Estimated arrival</span>
                <span className="text-sm font-extrabold">~{remainingMinutes} min</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/25">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-500"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          )}
        </section>

        {/* Live Rider GPS Map */}
        {order.orderType === "DELIVERY" &&
          order.riderLat !== null &&
          order.riderLat !== undefined &&
          order.riderLng !== null &&
          order.riderLng !== undefined && (
            <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-white shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <span className="inline-flex h-2 w-2 animate-pulse rounded-full bg-emerald-500" />
                  Live Rider Location
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${order.riderLat},${order.riderLng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[11px] font-bold text-emerald-800 hover:underline"
                >
                  Open Maps
                </a>
              </div>
              <iframe
                title="Live Rider Map"
                src={`https://www.openstreetmap.org/export/embed.html?bbox=${order.riderLng - 0.008},${order.riderLat - 0.006},${order.riderLng + 0.008},${order.riderLat + 0.006}&layer=mapnik&marker=${order.riderLat},${order.riderLng}`}
                className="h-56 w-full border-0"
                loading="lazy"
              />
              {order.riderLocationUpdatedAt && (
                <p className="px-4 py-2 text-[11px] text-slate-500">
                  Last GPS ping:{" "}
                  {new Date(order.riderLocationUpdatedAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    second: "2-digit",
                  })}
                </p>
              )}
            </section>
          )}

        {/* Delivery Partner Card */}
        {order.orderType === "DELIVERY" && order.deliveryBoyName && (
          <section className="flex items-center justify-between rounded-2xl border border-emerald-200 bg-emerald-50/80 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white">
                <Bike className="h-5 w-5" />
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Delivery Partner
                </p>
                <p className="text-sm font-bold text-slate-900">{order.deliveryBoyName}</p>
              </div>
            </div>
            {order.deliveryBoyPhone && (
              <a
                href={`tel:${order.deliveryBoyPhone}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Phone className="h-3.5 w-3.5" />
                Call
              </a>
            )}
          </section>
        )}

        {/* Stepper Progress */}
        {order.status !== "CANCELLED" && (
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Live Order Progress
            </h2>
            <ol className="mt-4 space-y-4">
              {steps.map((step, idx) => {
                const Icon = step.icon;
                const isDone = idx < currentIdx || isTerminal;
                const isCurrent = idx === currentIdx && !isTerminal;
                return (
                  <li key={step.key} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 transition ${
                        isDone
                          ? "border-emerald-600 bg-emerald-600 text-white"
                          : isCurrent
                            ? "border-emerald-800 bg-emerald-50 text-emerald-800 ring-4 ring-emerald-100"
                            : "border-slate-200 bg-slate-50 text-slate-400"
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p
                        className={`text-sm font-bold ${
                          isDone || isCurrent ? "text-slate-900" : "text-slate-400"
                        }`}
                      >
                        {step.label}
                        {isCurrent && (
                          <span className="ml-2 inline-block rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">
                            NOW
                          </span>
                        )}
                      </p>
                      <p className="text-xs text-slate-500">{step.sub}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {/* Address & Contact */}
        {(order.deliveryAddress || order.restaurant.phone) && (
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
            {order.deliveryAddress && (
              <div className="flex items-start gap-2.5 text-xs">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-emerald-800" />
                <div>
                  <p className="font-bold text-slate-900">Delivering to</p>
                  <p className="text-slate-600">{order.deliveryAddress}</p>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between border-t border-slate-100 pt-3">
              <div className="text-xs">
                <p className="font-bold text-slate-900">{order.restaurant.name}</p>
                {order.restaurant.address && (
                  <p className="text-slate-500">{order.restaurant.address}</p>
                )}
              </div>
              {order.restaurant.phone && (
                <a
                  href={`tel:${order.restaurant.phone}`}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-slate-100"
                >
                  <Phone className="h-3.5 w-3.5" />
                  Call Cafe
                </a>
              )}
            </div>
          </section>
        )}

        {/* Customer Feedback Card */}
        {(order.status === "DELIVERED" || order.status === "SERVED") && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4 shadow-xs">
            <h2 className="text-sm font-bold text-slate-900">How was your experience?</h2>
            {feedbackSaved ? (
              <div className="mt-2 space-y-2.5">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <Star
                      key={n}
                      className={`h-5 w-5 ${
                        n <= rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-slate-300"
                      }`}
                    />
                  ))}
                </div>
                {rating >= 4 && order.restaurant.googleReviewUrl ? (
                  <div className="space-y-2 rounded-xl border border-emerald-200 bg-white p-3">
                    <p className="text-xs font-semibold text-emerald-900">
                      Glad you loved it! Mind sharing a quick review on Google Maps?
                    </p>
                    <a
                      href={order.restaurant.googleReviewUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-800 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-900"
                    >
                      <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                      Post Review on Google Maps
                    </a>
                  </div>
                ) : (
                  <p className="text-xs font-medium text-emerald-700">
                    {rating <= 3
                      ? "Thank you! Your feedback has been shared privately with our manager."
                      : "Thank you for your feedback!"}
                  </p>
                )}
              </div>
            ) : (
              <form onSubmit={submitFeedback} className="mt-2.5 space-y-2.5">
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setRating(n)}
                      className="transition hover:scale-110"
                      aria-label={`Rate ${n} stars`}
                    >
                      <Star
                        className={`h-7 w-7 ${
                          n <= rating
                            ? "fill-amber-400 text-amber-400"
                            : "text-slate-300"
                        }`}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Share a quick comment (optional)..."
                  className="w-full rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs outline-none focus:border-amber-500"
                />
                <button
                  type="submit"
                  disabled={savingFeedback}
                  className="w-full rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {savingFeedback ? "Submitting..." : "Submit Rating"}
                </button>
              </form>
            )}
          </section>
        )}

        {/* Order Summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Order Summary
          </h2>
          <ul className="mt-3 space-y-1.5 border-b border-dashed border-slate-200 pb-3 text-xs text-slate-700">
            {order.items.map((item) => (
              <li key={item.id} className="flex justify-between">
                <span>
                  <strong>{item.quantity}x</strong> {item.name}
                </span>
                <span className="font-medium">
                  {formatPaiseToInr(item.unitPaise * item.quantity)}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-3 space-y-1 text-xs text-slate-600">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPaiseToInr(order.subtotalPaise)}</span>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatPaiseToInr(order.discountPaise)}</span>
              </div>
            )}
            {order.taxPaise > 0 && (
              <div className="flex justify-between">
                <span>GST</span>
                <span>{formatPaiseToInr(order.taxPaise)}</span>
              </div>
            )}
            <div className="flex justify-between border-t border-slate-100 pt-2 text-sm font-bold text-slate-900">
              <span>Total ({order.paymentMethod})</span>
              <span>{formatPaiseToInr(order.totalPaise)}</span>
            </div>
          </div>
        </section>

        <p className="text-center text-[11px] text-slate-400">
          Powered by DineLoop OS • Live Order Tracking
        </p>
      </div>
    </main>
  );
}
