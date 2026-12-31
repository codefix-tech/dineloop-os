"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Plus,
  Minus,
  ShoppingBag,
  Clock,
  CheckCircle2,
  QrCode,
  Smartphone,
  ExternalLink,
  Bike,
  UtensilsCrossed,
  Search,
  X,
} from "lucide-react";
import { formatPaiseToInr } from "@/lib/currency";
import { buildUpiPaymentUri } from "@/lib/upi";

export interface PublicMenuItem {
  id: string;
  category: string;
  name: string;
  description: string | null;
  pricePaise: number;
  isVeg: boolean;
}

interface ActiveOrderItem {
  id: string;
  name: string;
  unitPaise: number;
  quantity: number;
}

interface ActiveOrder {
  id: string;
  guestName: string;
  status:
    | "PENDING"
    | "PREPARING"
    | "READY"
    | "OUT_FOR_DELIVERY"
    | "DELIVERED"
    | "SERVED"
    | "CANCELLED";
  totalPaise: number;
  discountPaise: number;
  couponCode: string | null;
  items: ActiveOrderItem[];
}

interface MenuOrderClientProps {
  restaurantSlug: string;
  restaurantName: string;
  upiId?: string | null;
  paymentQrDataUrl?: string | null;
  orderingEnabled?: boolean;
  tableToken?: string;
  tableLabel?: string;
  items: PublicMenuItem[];
}

export function MenuOrderClient({
  restaurantSlug,
  restaurantName,
  upiId,
  paymentQrDataUrl,
  orderingEnabled = true,
  tableToken,
  tableLabel,
  items,
}: MenuOrderClientProps) {
  const router = useRouter();
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderType, setOrderType] = useState<"DINE_IN" | "DELIVERY">(
    tableToken ? "DINE_IN" : "DELIVERY",
  );
  const [guestName, setGuestName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [couponCode, setCouponCode] = useState("");
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [justPlaced, setJustPlaced] = useState(false);
  const [lastOrderId, setLastOrderId] = useState<string | null>(null);
  const [tableOrders, setTableOrders] = useState<ActiveOrder[]>([]);
  const [showPayBox, setShowPayBox] = useState(false);
  const [generatedQrUrl, setGeneratedQrUrl] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [dietFilter, setDietFilter] = useState<"ALL" | "VEG" | "NON_VEG">("ALL");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [cartOpen, setCartOpen] = useState(false);

  const fetchTableOrders = useCallback(async () => {
    if (!tableToken) return;
    try {
      const res = await fetch(
        `/api/public/orders?slug=${encodeURIComponent(restaurantSlug)}&table=${encodeURIComponent(tableToken)}`,
      );
      if (res.ok) {
        const data = (await res.json()) as { orders: ActiveOrder[] };
        setTableOrders(data.orders);
      }
    } catch {
      // Ignore transient polling errors
    }
  }, [restaurantSlug, tableToken]);

  useEffect(() => {
    const storageKey = `dineloop_wlcm_${restaurantSlug}`;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const saved = JSON.parse(raw) as { code?: string; redeemed?: boolean };
        if (saved?.code && !saved.redeemed) {
          setCouponCode(saved.code);
        }
      }
    } catch {
      // Ignore storage errors
    }

    function onCouponUnlocked(ev: Event) {
      const custom = ev as CustomEvent<{ code?: string; redeemed?: boolean }>;
      if (custom.detail?.code && !custom.detail.redeemed) {
        setCouponCode(custom.detail.code);
      }
    }

    window.addEventListener("dineloop:coupon", onCouponUnlocked);
    return () => window.removeEventListener("dineloop:coupon", onCouponUnlocked);
  }, [restaurantSlug]);

  useEffect(() => {
    void fetchTableOrders();
    if (!tableToken) return;
    const timer = setInterval(() => void fetchTableOrders(), 8000);
    return () => clearInterval(timer);
  }, [fetchTableOrders, tableToken]);

  function updateQty(id: string, delta: number) {
    setCart((prev) => {
      const next = (prev[id] ?? 0) + delta;
      if (next <= 0) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: next };
    });
  }

  const cartEntries = Object.entries(cart)
    .map(([id, qty]) => {
      const item = items.find((m) => m.id === id);
      return item ? { item, qty } : null;
    })
    .filter((x): x is { item: PublicMenuItem; qty: number } => x !== null);

  const cartTotalPaise = cartEntries.reduce(
    (sum, entry) => sum + entry.item.pricePaise * entry.qty,
    0,
  );
  const totalCount = cartEntries.reduce((sum, entry) => sum + entry.qty, 0);

  async function handlePlaceOrder(e: React.FormEvent) {
    e.preventDefault();
    if (cartEntries.length === 0) return;
    setError(null);
    setJustPlaced(false);
    setSubmitting(true);

    try {
      const res = await fetch("/api/public/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          restaurantSlug,
          tableToken: orderType === "DINE_IN" ? tableToken : undefined,
          orderType,
          guestName: guestName || "Guest",
          customerPhone: orderType === "DELIVERY" ? customerPhone.trim() : undefined,
          deliveryAddress: orderType === "DELIVERY" ? deliveryAddress.trim() : undefined,
          couponCode: couponCode || undefined,
          notes: notes || undefined,
          items: cartEntries.map((e) => ({ menuItemId: e.item.id, quantity: e.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not place order");
        return;
      }
      if (couponCode) {
        try {
          const storageKey = `dineloop_wlcm_${restaurantSlug}`;
          const raw = localStorage.getItem(storageKey);
          if (raw) {
            const saved = JSON.parse(raw) as { code?: string; redeemed?: boolean };
            if (saved?.code === couponCode) {
              localStorage.setItem(
                storageKey,
                JSON.stringify({ ...saved, redeemed: true }),
              );
            }
          }
        } catch {
          // Ignore storage errors
        }
      }
      setCart({});
      setCouponCode("");
      setNotes("");
      setCartOpen(false);
      setJustPlaced(true);
      const placedId = data.order?.id as string | undefined;
      setLastOrderId(placedId ?? null);

      if (orderType === "DELIVERY" && placedId) {
        router.push(`/track/${placedId}`);
        return;
      }

      if (tableToken) {
        await fetchTableOrders();
      } else {
        setTableOrders((prev) => [data.order, ...prev]);
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const allCategories = useMemo(
    () => ["ALL", ...Array.from(new Set(items.map((m) => m.category)))],
    [items],
  );

  const deferredSearch = useDeferredValue(search);

  const filteredItems = useMemo(() => {
    const q = deferredSearch.trim().toLowerCase();
    return items.filter((item) => {
      if (dietFilter === "VEG" && !item.isVeg) return false;
      if (dietFilter === "NON_VEG" && item.isVeg) return false;
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.category.toLowerCase().includes(q) &&
        !(item.description ?? "").toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [items, deferredSearch, dietFilter, selectedCategory]);

  const categories = new Map<string, PublicMenuItem[]>();
  for (const item of filteredItems) {
    const list = categories.get(item.category) ?? [];
    list.push(item);
    categories.set(item.category, list);
  }

  const runningTableBill = tableOrders.reduce((sum, o) => sum + o.totalPaise, 0);
  const canPayOnline = Boolean(upiId || paymentQrDataUrl);
  const upiPayUri =
    upiId && runningTableBill > 0
      ? buildUpiPaymentUri({
          upiId,
          payeeName: restaurantName,
          amountPaise: runningTableBill,
          note: tableLabel ? `${tableLabel} Bill` : `${restaurantName} Bill`,
        })
      : null;

  useEffect(() => {
    if (!showPayBox || !upiPayUri) {
      setGeneratedQrUrl(null);
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(upiPayUri, { width: 220, margin: 1 })
      .then((url) => {
        if (!cancelled) setGeneratedQrUrl(url);
      })
      .catch(() => {
        if (!cancelled) setGeneratedQrUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [showPayBox, upiPayUri]);

  return (
    <div className="space-y-8">
      {tableOrders.length > 0 && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-950">
              <Clock className="h-4 w-4" />
              <h2 className="text-sm font-bold">Active Table Orders</h2>
            </div>
            <span className="text-sm font-bold text-emerald-950">
              Bill: {formatPaiseToInr(runningTableBill)}
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {tableOrders.map((order) => (
              <div
                key={order.id}
                className="flex flex-col gap-2 rounded-xl bg-white px-3 py-2.5 text-xs shadow-2xs sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <span className="font-semibold text-slate-900">{order.guestName}: </span>
                  <span className="break-words text-slate-600">
                    {order.items.map((i) => `${i.quantity}x ${i.name}`).join(", ")}
                  </span>
                </div>
                <div className="flex shrink-0 items-center gap-1.5 self-start sm:ml-2 sm:self-auto">
                  <span className="rounded-full bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                    {order.status.replaceAll("_", " ")}
                  </span>
                  <Link
                    href={`/track/${order.id}`}
                    className="inline-flex items-center gap-0.5 rounded-full bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-900 hover:bg-emerald-100"
                  >
                    Track
                    <ExternalLink className="h-2.5 w-2.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {canPayOnline && runningTableBill > 0 && (
            <div className="mt-3 border-t border-emerald-200/80 pt-3">
              <button
                type="button"
                onClick={() => setShowPayBox((v) => !v)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 py-2.5 text-xs font-bold text-white hover:bg-emerald-900"
              >
                <QrCode className="h-4 w-4" />
                {showPayBox
                  ? "Hide Payment QR"
                  : `Pay Bill via UPI (${formatPaiseToInr(runningTableBill)})`}
              </button>

              {showPayBox && (
                <div className="mt-3 space-y-3 rounded-xl bg-white p-4 text-center shadow-xs">
                  {upiPayUri && (
                    <a
                      href={upiPayUri}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Smartphone className="h-4 w-4" />
                      Open PhonePe / GPay / Paytm
                    </a>
                  )}

                  {generatedQrUrl ? (
                    <div className="flex flex-col items-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={generatedQrUrl}
                        alt="Exact Amount UPI QR"
                        className="h-44 w-44 rounded-lg border border-slate-200 p-1"
                      />
                      <p className="mt-1.5 text-xs font-bold text-slate-900">
                        Scan to pay {formatPaiseToInr(runningTableBill)}
                      </p>
                      {upiId && <p className="font-mono text-[11px] text-slate-500">{upiId}</p>}
                    </div>
                  ) : (
                    paymentQrDataUrl && (
                      <div className="flex flex-col items-center">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={paymentQrDataUrl}
                          alt={`${restaurantName} Payment QR`}
                          className="max-h-56 w-auto rounded-lg border border-slate-200 object-contain p-1"
                        />
                        <p className="mt-1.5 text-xs font-bold text-slate-900">
                          Scan &amp; pay {formatPaiseToInr(runningTableBill)}
                        </p>
                        {upiId && <p className="font-mono text-[11px] text-slate-500">{upiId}</p>}
                      </div>
                    )
                  )}

                  <p className="rounded-lg bg-amber-50 px-3 py-2 text-[11px] font-medium text-amber-900">
                    After paying, show the confirmation screen to your server so your bill is marked PAID.
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {justPlaced && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>Order sent to the kitchen! Your items are being prepared.</span>
          </div>
          {lastOrderId && (
            <Link
              href={`/track/${lastOrderId}`}
              className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-800"
            >
              Track Live
              <ExternalLink className="h-3 w-3" />
            </Link>
          )}
        </div>
      )}

      {items.length > 0 && (
        <div className="sticky top-0 z-10 space-y-2.5 bg-slate-50/95 py-2 backdrop-blur-xs">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative min-w-0 flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes, coffee, snacks..."
                className="w-full min-w-0 rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-base outline-none focus:border-emerald-700 sm:text-xs"
              />
            </div>

            <div className="inline-flex w-full shrink-0 rounded-xl border border-slate-200 bg-white p-0.5 text-xs font-bold sm:w-auto sm:text-[11px]">
              {(
                [
                  { id: "ALL", label: "All" },
                  { id: "VEG", label: "Veg" },
                  { id: "NON_VEG", label: "Non-Veg" },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDietFilter(opt.id)}
                  className={`flex-1 rounded-lg px-2.5 py-1.5 transition sm:flex-none ${
                    dietFilter === opt.id
                      ? "bg-emerald-900 text-white"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {allCategories.length > 2 && (
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {allCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-semibold transition ${
                    selectedCategory === cat
                      ? "bg-emerald-900 text-white"
                      : "border border-slate-200 bg-white text-slate-600 hover:border-emerald-300"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {categories.size === 0 ? (
        <p className="rounded-2xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-500">
          {items.length === 0 ? "Menu items coming soon." : "No dishes match your filter."}
        </p>
      ) : (
        <div className="max-h-[62dvh] space-y-6 overflow-y-auto overscroll-contain pr-1">
          {Array.from(categories.entries()).map(([category, catItems]) => (
            <div key={category}>
              <h2 className="mb-3 text-sm font-bold uppercase tracking-wider text-slate-500">
                {category}
              </h2>
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {catItems.map((item) => {
                  const qty = cart[item.id] ?? 0;
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-xs sm:gap-4 sm:p-4"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            title={item.isVeg ? "Vegetarian" : "Non-Vegetarian"}
                            className={`inline-block h-3 w-3 shrink-0 rounded-xs border p-0.5 ${
                              item.isVeg ? "border-emerald-600" : "border-red-600"
                            }`}
                          >
                            <span
                              className={`block h-full w-full rounded-full ${
                                item.isVeg ? "bg-emerald-600" : "bg-red-600"
                              }`}
                            />
                          </span>
                          <h3 className="truncate font-semibold text-slate-900">{item.name}</h3>
                        </div>
                        {item.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-slate-500">{item.description}</p>
                        )}
                        <p className="mt-1.5 text-sm font-bold text-slate-900">
                          {formatPaiseToInr(item.pricePaise)}
                        </p>
                      </div>

                      {orderingEnabled && (
                        <div className="shrink-0">
                          {qty === 0 ? (
                            <button
                              type="button"
                              onClick={() => updateQty(item.id, 1)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-900 hover:bg-slate-100"
                            >
                              <Plus className="h-3.5 w-3.5" />
                              Add
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-2 py-1 text-white">
                              <button
                                type="button"
                                onClick={() => updateQty(item.id, -1)}
                                className="p-1 hover:text-amber-400"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="min-w-4 text-center text-xs font-bold">{qty}</span>
                              <button
                                type="button"
                                onClick={() => updateQty(item.id, 1)}
                                className="p-1 hover:text-amber-400"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      {orderingEnabled && totalCount > 0 && (
        <>
          {/* Always-visible Floating Cart Bar */}
          <div className="fixed inset-x-3 bottom-3 z-40 mx-auto max-w-xl sm:bottom-4">
            <button
              type="button"
              onClick={() => setCartOpen(true)}
              className="flex w-full items-center justify-between gap-3 rounded-2xl bg-emerald-900 px-4 py-3 text-white shadow-xl shadow-emerald-950/25 transition hover:bg-emerald-800"
            >
              <div className="flex items-center gap-2.5 text-left">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-white/15">
                  <ShoppingBag className="h-4 w-4 text-amber-400" />
                </span>
                <div>
                  <p className="text-xs font-bold">
                    {totalCount} {totalCount === 1 ? "Item" : "Items"} in Cart
                  </p>
                  <p className="text-[11px] text-emerald-100">
                    {formatPaiseToInr(cartTotalPaise)}
                    {couponCode ? ` • ${couponCode} applied` : ""}
                  </p>
                </div>
              </div>
              <span className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950">
                View Cart &amp; Order →
              </span>
            </button>
          </div>

          {/* Slide-Up Checkout Modal */}
          {cartOpen && (
            <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/50 p-0 sm:items-center sm:p-4">
              <form
                onSubmit={handlePlaceOrder}
                className="max-h-[88dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl"
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 font-bold text-slate-900">
                    <ShoppingBag className="h-4 w-4 text-amber-600" />
                    <span>
                      Your Order ({totalCount} {totalCount === 1 ? "Item" : "Items"})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setCartOpen(false)}
                    className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
                    aria-label="Close cart"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                {/* Cart Items Review */}
                <div className="mt-3 max-h-40 space-y-2 overflow-y-auto pr-1">
                  {cartEntries.map(({ item, qty }) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-slate-900">{item.name}</p>
                        <p className="text-[11px] text-slate-500">
                          {formatPaiseToInr(item.pricePaise)} × {qty}
                        </p>
                      </div>
                      <div className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-1.5 py-0.5 text-white">
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, -1)}
                          className="p-0.5 hover:text-amber-400"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="min-w-4 text-center text-[11px] font-bold">{qty}</span>
                        <button
                          type="button"
                          onClick={() => updateQty(item.id, 1)}
                          className="p-0.5 hover:text-amber-400"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                  <button
                    type="button"
                    onClick={() => setOrderType("DINE_IN")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                      orderType === "DINE_IN"
                        ? "bg-slate-900 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <UtensilsCrossed className="h-3.5 w-3.5" />
                    Dine-In
                  </button>
                  <button
                    type="button"
                    onClick={() => setOrderType("DELIVERY")}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-bold transition ${
                      orderType === "DELIVERY"
                        ? "bg-emerald-800 text-white"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Bike className="h-3.5 w-3.5" />
                    Home Delivery
                  </button>
                </div>

                <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={guestName}
                    onChange={(e) => setGuestName(e.target.value)}
                    placeholder="Your name (e.g. Aarav)"
                    className="w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-base outline-none focus:border-amber-500 sm:text-xs"
                  />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="Coupon code (optional)"
                    className="w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2 font-mono text-base uppercase outline-none focus:border-amber-500 sm:text-xs"
                  />
                </div>

                {orderType === "DELIVERY" && (
                  <div className="mt-2 space-y-2">
                    <input
                      type="tel"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="10-digit mobile number for delivery updates"
                      className="w-full min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-base outline-none focus:border-emerald-700 sm:text-xs"
                    />
                    <input
                      type="text"
                      required
                      value={deliveryAddress}
                      onChange={(e) => setDeliveryAddress(e.target.value)}
                      placeholder="Full delivery address (flat, street, landmark)"
                      className="w-full min-w-0 rounded-xl border border-emerald-200 bg-emerald-50/40 px-3 py-2 text-base outline-none focus:border-emerald-700 sm:text-xs"
                    />
                  </div>
                )}
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Cooking notes (e.g. less sugar, extra hot)"
                  className="mt-2 w-full min-w-0 rounded-xl border border-slate-300 px-3 py-2 text-base outline-none focus:border-amber-500 sm:text-xs"
                />

                {error && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-4 w-full rounded-xl bg-emerald-900 py-3 text-sm font-bold text-white hover:bg-emerald-800 disabled:opacity-60"
                >
                  {submitting
                    ? "Sending to Kitchen..."
                    : `Place Order (${formatPaiseToInr(cartTotalPaise)})`}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
