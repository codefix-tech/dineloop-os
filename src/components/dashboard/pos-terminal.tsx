"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import {
  Search,
  Plus,
  Minus,
  Printer,
  ChefHat,
  CreditCard,
  Banknote,
  Smartphone,
  CheckCircle2,
  QrCode,
  ExternalLink,
  Clock,
  Power,
  PauseCircle,
  PlayCircle,
  Receipt,
  X,
} from "lucide-react";
import { formatPaiseToInr } from "@/lib/currency";
import { buildUpiPaymentUri } from "@/lib/upi";

interface PosMenuItem {
  id: string;
  category: string;
  name: string;
  pricePaise: number;
  isVeg: boolean;
  isAvailable?: boolean;
}

interface PosTable {
  id: string;
  label: string;
  openSessionId: string | null;
  openedAt?: string | null;
  runningTotalPaise: number;
}

interface PosTerminalProps {
  restaurantName: string;
  restaurantPhone?: string | null;
  restaurantAddress?: string | null;
  restaurantGstNumber?: string | null;
  restaurantUpiId?: string | null;
  restaurantPaymentQrDataUrl?: string | null;
  tables: PosTable[];
  menuItems: PosMenuItem[];
}

interface ReceiptPreview {
  orderId: string;
  invoiceNumber: string;
  guestName: string;
  orderType: string;
  tableLabel: string;
  paymentMethod: string;
  paymentReference?: string | null;
  subtotalPaise: number;
  taxPaise: number;
  discountPaise: number;
  totalPaise: number;
  items: Array<{ name: string; quantity: number; unitPaise: number }>;
}

interface HeldBill {
  id: string;
  label: string;
  orderType: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  tableId: string;
  guestName: string;
  cart: Record<string, number>;
  itemCount: number;
  totalPaise: number;
  heldAt: string;
}

interface SearchedBillRow {
  id: string;
  invoiceNumber: string | null;
  orderType: string;
  guestName: string;
  tableLabel: string;
  paymentMethod: string;
  paymentReference: string | null;
  status: string;
  subtotalPaise: number;
  taxPaise: number;
  discountPaise: number;
  totalPaise: number;
  createdAt: string;
  items: Array<{ name: string; quantity: number; unitPaise: number }>;
}

export function PosTerminal({
  restaurantName,
  restaurantPhone,
  restaurantAddress,
  restaurantGstNumber,
  restaurantUpiId,
  restaurantPaymentQrDataUrl,
  tables,
  menuItems: initialMenuItems,
}: PosTerminalProps) {
  const router = useRouter();
  const [menuItems, setMenuItems] = useState<PosMenuItem[]>(initialMenuItems);
  const [stockToggleMode, setStockToggleMode] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [orderType, setOrderType] = useState<"DINE_IN" | "TAKEAWAY" | "DELIVERY">("DINE_IN");
  const [selectedTableId, setSelectedTableId] = useState<string>(tables[0]?.id ?? "");
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [cart, setCart] = useState<Record<string, number>>({});
  const [guestName, setGuestName] = useState("Walk-In Guest");
  const [customerPhone, setCustomerPhone] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState("");
  const [estimatedMinutes, setEstimatedMinutes] = useState("35");
  const [couponCode, setCouponCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<"UPI" | "CASH" | "CARD">("UPI");
  const [paymentReference, setPaymentReference] = useState("");
  const [showUpiQr, setShowUpiQr] = useState(false);
  const [upiQrDataUrl, setUpiQrDataUrl] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<ReceiptPreview | null>(null);
  const [heldBills, setHeldBills] = useState<HeldBill[]>([]);
  const [showBillSearch, setShowBillSearch] = useState(false);
  const [billQuery, setBillQuery] = useState("");
  const [searchedBills, setSearchedBills] = useState<SearchedBillRow[]>([]);
  const [searchingBills, setSearchingBills] = useState(false);

  const categories = useMemo(
    () => ["ALL", ...Array.from(new Set(menuItems.map((m) => m.category)))],
    [menuItems],
  );

  useEffect(() => {
    const clock = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(clock);
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem("dineloop_held_bills");
      if (saved) setHeldBills(JSON.parse(saved) as HeldBill[]);
    } catch {
      // Ignore storage errors
    }
  }, []);

  function persistHeldBills(next: HeldBill[]) {
    setHeldBills(next);
    try {
      window.localStorage.setItem("dineloop_held_bills", JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  function holdCurrentBill() {
    if (cartEntries.length === 0) return;
    const held: HeldBill = {
      id: `hold-${Date.now()}`,
      label: currentTableLabel,
      orderType,
      tableId: selectedTableId,
      guestName: guestName || "Walk-In Guest",
      cart: { ...cart },
      itemCount: cartEntries.reduce((s, e) => s + e.qty, 0),
      totalPaise: grandTotalPaise,
      heldAt: new Date().toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }),
    };
    persistHeldBills([held, ...heldBills]);
    setCart({});
    setCouponCode("");
    setError(null);
  }

  function resumeHeldBill(bill: HeldBill) {
    setOrderType(bill.orderType);
    if (bill.tableId) setSelectedTableId(bill.tableId);
    setGuestName(bill.guestName);
    setCart(bill.cart);
    persistHeldBills(heldBills.filter((b) => b.id !== bill.id));
  }

  async function runBillSearch(queryText: string) {
    setSearchingBills(true);
    try {
      const res = await fetch(
        `/api/dashboard/orders/search?q=${encodeURIComponent(queryText.trim())}`,
      );
      if (res.ok) {
        const data = (await res.json()) as { orders: SearchedBillRow[] };
        setSearchedBills(data.orders);
      }
    } finally {
      setSearchingBills(false);
    }
  }

  function openBillSearch() {
    setShowBillSearch(true);
    void runBillSearch(billQuery);
  }

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return menuItems.filter((item) => {
      if (!stockToggleMode && item.isAvailable === false) return false;
      if (selectedCategory !== "ALL" && item.category !== selectedCategory) return false;
      if (q && !item.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [menuItems, search, selectedCategory, stockToggleMode]);

  async function toggleItemAvailability(item: PosMenuItem) {
    const nextAvailable = item.isAvailable === false;
    setTogglingId(item.id);
    setMenuItems((prev) =>
      prev.map((m) => (m.id === item.id ? { ...m, isAvailable: nextAvailable } : m)),
    );
    if (!nextAvailable) {
      setCart((prev) => {
        if (!prev[item.id]) return prev;
        const copy = { ...prev };
        delete copy[item.id];
        return copy;
      });
    }
    try {
      const res = await fetch(`/api/dashboard/menu/${item.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isAvailable: nextAvailable }),
      });
      if (!res.ok) {
        // Revert on failure
        setMenuItems((prev) =>
          prev.map((m) => (m.id === item.id ? { ...m, isAvailable: !nextAvailable } : m)),
        );
      }
    } finally {
      setTogglingId(null);
    }
  }

  const cartEntries = useMemo(
    () =>
      Object.entries(cart)
        .map(([id, qty]) => {
          const item = menuItems.find((m) => m.id === id);
          return item ? { item, qty } : null;
        })
        .filter((x): x is { item: PosMenuItem; qty: number } => x !== null),
    [cart, menuItems],
  );

  const subtotalPaise = cartEntries.reduce(
    (sum, e) => sum + e.item.pricePaise * e.qty,
    0,
  );
  const gstPaise = Math.round(subtotalPaise * 0.05);
  const grandTotalPaise = subtotalPaise + gstPaise;

  const currentTableLabel =
    orderType === "DINE_IN"
      ? tables.find((t) => t.id === selectedTableId)?.label ?? "Table"
      : orderType;

  useEffect(() => {
    if (!showUpiQr || paymentMethod !== "UPI" || !restaurantUpiId || grandTotalPaise <= 0) {
      setUpiQrDataUrl(null);
      return;
    }

    let cancelled = false;
    const uri = buildUpiPaymentUri({
      upiId: restaurantUpiId,
      payeeName: restaurantName,
      amountPaise: grandTotalPaise,
      note: `${currentTableLabel} - ${guestName || "Guest"}`,
    });

    QRCode.toDataURL(uri, { width: 220, margin: 1 })
      .then((url) => {
        if (!cancelled) setUpiQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setUpiQrDataUrl(null);
      });

    return () => {
      cancelled = true;
    };
  }, [showUpiQr, paymentMethod, restaurantUpiId, restaurantName, grandTotalPaise, currentTableLabel, guestName]);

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

  async function submitOrder(settleNow: boolean) {
    if (cartEntries.length === 0) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/pos/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          orderType,
          tableId: orderType === "DINE_IN" ? selectedTableId : undefined,
          guestName: guestName || "Walk-In Guest",
          customerPhone: orderType === "DELIVERY" && customerPhone.trim() ? customerPhone.trim() : undefined,
          deliveryAddress: orderType === "DELIVERY" && deliveryAddress.trim() ? deliveryAddress.trim() : undefined,
          estimatedMinutes:
            orderType === "DELIVERY" && Number(estimatedMinutes) >= 5
              ? Number(estimatedMinutes)
              : undefined,
          couponCode: couponCode || undefined,
          paymentMethod: settleNow ? paymentMethod : "UNPAID",
          paymentReference: settleNow && paymentReference.trim() ? paymentReference.trim() : undefined,
          settleNow,
          items: cartEntries.map((e) => ({ menuItemId: e.item.id, quantity: e.qty })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to process order");
        return;
      }

      const tableLabel =
        orderType === "DINE_IN"
          ? tables.find((t) => t.id === selectedTableId)?.label ?? "Table"
          : orderType;

      setReceipt({
        orderId: data.order.id,
        invoiceNumber: data.order.invoiceNumber ?? "INV-POS",
        guestName: data.order.guestName,
        orderType,
        tableLabel,
        paymentMethod: settleNow ? paymentMethod : "UNPAID (KOT)",
        paymentReference: data.order.paymentReference ?? null,
        subtotalPaise: data.order.subtotalPaise,
        taxPaise: data.order.taxPaise,
        discountPaise: data.order.discountPaise,
        totalPaise: data.order.totalPaise,
        items: data.order.items,
      });

      setCart({});
      setCouponCode("");
      setCustomerPhone("");
      setDeliveryAddress("");
      setPaymentReference("");
      setShowUpiQr(false);
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-4 p-6">
      {/* Visual Table Floor Plan Strip */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs print:hidden">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Floor Plan &amp; Order Mode
          </p>
          <div className="flex gap-1.5 rounded-xl bg-slate-100 p-1">
            {(["DINE_IN", "TAKEAWAY", "DELIVERY"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setOrderType(mode)}
                className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                  orderType === mode
                    ? "bg-slate-900 text-white"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                {mode.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        {orderType === "DINE_IN" && (
          <div className="mt-3 flex flex-wrap gap-2">
            {tables.map((t) => {
              const isSelected = t.id === selectedTableId;
              const isOccupied = t.openSessionId !== null;
              const elapsedMins =
                isOccupied && t.openedAt
                  ? Math.max(0, Math.floor((nowMs - new Date(t.openedAt).getTime()) / 60_000))
                  : null;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTableId(t.id)}
                  className={`flex min-w-[132px] flex-col items-start rounded-xl border px-3.5 py-2 text-left transition ${
                    isSelected
                      ? "border-slate-900 bg-slate-900 text-white"
                      : isOccupied
                        ? "border-emerald-300 bg-emerald-50 text-emerald-950"
                        : "border-emerald-200 bg-emerald-50/70 text-emerald-950 hover:border-emerald-400"
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-xs font-bold">{t.label}</span>
                    {elapsedMins !== null && (
                      <span
                        className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                          isSelected
                            ? "bg-white/15 text-amber-300"
                            : elapsedMins >= 45
                              ? "bg-rose-100 text-rose-700"
                              : "bg-emerald-100 text-emerald-800"
                        }`}
                      >
                        <Clock className="h-2.5 w-2.5" />
                        {elapsedMins}m
                      </span>
                    )}
                  </div>
                  <span
                    className={`mt-0.5 text-[11px] font-medium ${
                      isSelected
                        ? "text-amber-300"
                        : isOccupied
                          ? "text-emerald-800"
                          : "text-emerald-700"
                    }`}
                  >
                    {isOccupied ? `Running • ${formatPaiseToInr(t.runningTotalPaise)}` : "Available"}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 2-Column POS Workspace */}
      <div className="grid gap-6 lg:grid-cols-12 print:hidden">
        {/* Left: Menu Catalog */}
        <div className="space-y-4 lg:col-span-7">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search dishes, coffee, snacks..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-amber-500"
              />
            </div>
            <button
              type="button"
              onClick={openBillSearch}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Receipt className="h-3.5 w-3.5 text-emerald-800" />
              Find Bill
            </button>
            <button
              type="button"
              onClick={() => setStockToggleMode((v) => !v)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                stockToggleMode
                  ? "border-rose-300 bg-rose-600 text-white shadow-xs"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Power className="h-3.5 w-3.5" />
              {stockToggleMode ? "Done Stock Toggle" : "Item On/Off"}
            </button>
          </div>

          {stockToggleMode && (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-800">
              Stock Toggle Mode: tap any dish below to instantly mark it <strong>ON</strong> or{" "}
              <strong>OFF</strong> on both POS and your customer QR menu.
            </p>
          )}

          <div className="flex flex-wrap gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedCategory === cat
                    ? "bg-slate-900 text-white"
                    : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredItems.map((item) => {
              const qty = cart[item.id] ?? 0;
              const isAvailable = item.isAvailable !== false;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={togglingId === item.id}
                  onClick={() =>
                    stockToggleMode
                      ? void toggleItemAvailability(item)
                      : updateQty(item.id, 1)
                  }
                  className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                    stockToggleMode
                      ? isAvailable
                        ? "border-emerald-200 bg-emerald-50/40 hover:border-emerald-400"
                        : "border-rose-200 bg-rose-50/60 opacity-80 hover:border-rose-400"
                      : qty > 0
                        ? "border-amber-500 bg-amber-50/50 shadow-xs"
                        : "border-slate-200 bg-white hover:border-slate-300"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-block h-3 w-3 rounded-xs border p-0.5 ${
                          item.isVeg ? "border-emerald-600" : "border-red-600"
                        }`}
                      >
                        <span
                          className={`block h-full w-full rounded-full ${
                            item.isVeg ? "bg-emerald-600" : "bg-red-600"
                          }`}
                        />
                      </span>
                      {stockToggleMode ? (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                            isAvailable
                              ? "bg-emerald-600 text-white"
                              : "bg-rose-600 text-white"
                          }`}
                        >
                          {isAvailable ? "ON" : "OFF"}
                        </span>
                      ) : (
                        qty > 0 && (
                          <span className="rounded-full bg-slate-900 px-2 py-0.5 text-[11px] font-bold text-white">
                            x{qty}
                          </span>
                        )
                      )}
                    </div>
                    <p
                      className={`mt-2 font-semibold ${
                        !isAvailable ? "text-slate-500 line-through" : "text-slate-900"
                      }`}
                    >
                      {item.name}
                    </p>
                    <p className="text-[11px] text-slate-500">{item.category}</p>
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    {formatPaiseToInr(item.pricePaise)}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Current Bill & Settlement */}
        <div className="lg:col-span-5">
          <div className="sticky top-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Current Bill</h2>
                <p className="text-xs text-slate-500">
                  {orderType === "DINE_IN"
                    ? tables.find((t) => t.id === selectedTableId)?.label ?? "Select Table"
                    : orderType}
                </p>
              </div>
              {cartEntries.length > 0 && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={holdCurrentBill}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 hover:bg-amber-100"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    Hold
                  </button>
                  <button
                    type="button"
                    onClick={() => setCart({})}
                    className="text-xs font-medium text-red-600 hover:underline"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>

            {heldBills.length > 0 && (
              <div className="mt-2.5 space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-amber-800">
                  Held Bills ({heldBills.length})
                </p>
                {heldBills.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs shadow-2xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-slate-900">
                        {b.label} • {b.guestName}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {b.itemCount} items • {formatPaiseToInr(b.totalPaise)} • {b.heldAt}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => resumeHeldBill(b)}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-900 px-2 py-1 text-[10px] font-bold text-white"
                      >
                        <PlayCircle className="h-3 w-3" />
                        Resume
                      </button>
                      <button
                        type="button"
                        onClick={() => persistHeldBills(heldBills.filter((x) => x.id !== b.id))}
                        className="p-1 text-slate-400 hover:text-red-600"
                        title="Discard held bill"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="mt-3 max-h-60 space-y-2 overflow-y-auto">
              {cartEntries.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-400">
                  Tap menu items on the left to build a bill.
                </p>
              ) : (
                cartEntries.map(({ item, qty }) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between gap-2 text-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium text-slate-900">{item.name}</p>
                      <p className="text-xs text-slate-500">
                        {formatPaiseToInr(item.pricePaise)} each
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 px-1.5 py-1">
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, -1)}
                        className="p-0.5 text-slate-700 hover:text-slate-950"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="min-w-5 text-center text-xs font-bold">{qty}</span>
                      <button
                        type="button"
                        onClick={() => updateQty(item.id, 1)}
                        className="p-0.5 text-slate-700 hover:text-slate-950"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <span className="w-16 text-right font-semibold text-slate-900">
                      {formatPaiseToInr(item.pricePaise * qty)}
                    </span>
                  </div>
                ))
              )}
            </div>

            <div className="mt-4 space-y-2 border-t border-slate-100 pt-3">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Guest Name"
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-amber-500"
                />
                <input
                  type="text"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                  placeholder="Coupon Code"
                  className="rounded-xl border border-slate-200 px-3 py-1.5 font-mono text-xs uppercase outline-none focus:border-amber-500"
                />
              </div>

              {orderType === "DELIVERY" && (
                <div className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-2.5">
                  <div className="grid grid-cols-3 gap-2">
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Customer Phone"
                      className="col-span-2 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-700"
                    />
                    <input
                      type="number"
                      min={5}
                      max={180}
                      value={estimatedMinutes}
                      onChange={(e) => setEstimatedMinutes(e.target.value)}
                      placeholder="ETA (m)"
                      className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-xs outline-none focus:border-emerald-700"
                    />
                  </div>
                  <input
                    type="text"
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="Home delivery address (flat, street, landmark)"
                    className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-700"
                  />
                </div>
              )}

              <div className="space-y-1 pt-2 text-xs text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatPaiseToInr(subtotalPaise)}</span>
                </div>
                <div className="flex justify-between">
                  <span>GST (5% — CGST 2.5% + SGST 2.5%)</span>
                  <span>{formatPaiseToInr(gstPaise)}</span>
                </div>
                <div className="flex justify-between border-t border-slate-100 pt-1.5 text-base font-bold text-slate-900">
                  <span>Grand Total</span>
                  <span>{formatPaiseToInr(grandTotalPaise)}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-2">
                {(
                  [
                    { id: "UPI", label: "UPI", icon: Smartphone },
                    { id: "CASH", label: "Cash", icon: Banknote },
                    { id: "CARD", label: "Card", icon: CreditCard },
                  ] as const
                ).map((pm) => {
                  const Icon = pm.icon;
                  return (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setPaymentMethod(pm.id)}
                      className={`flex items-center justify-center gap-1 rounded-xl border py-2 text-xs font-semibold transition ${
                        paymentMethod === pm.id
                          ? "border-slate-900 bg-slate-900 text-white"
                          : "border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {pm.label}
                    </button>
                  );
                })}
              </div>

              {paymentMethod === "UPI" && (
                <div className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-emerald-950">
                      {restaurantUpiId
                        ? `UPI: ${restaurantUpiId}`
                        : restaurantPaymentQrDataUrl
                          ? "Custom QR ready"
                          : "Add UPI ID or QR in Settings"}
                    </span>
                    {(restaurantUpiId || restaurantPaymentQrDataUrl) && grandTotalPaise > 0 && (
                      <button
                        type="button"
                        onClick={() => setShowUpiQr((v) => !v)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-800 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-900"
                      >
                        <QrCode className="h-3.5 w-3.5" />
                        {showUpiQr ? "Hide QR" : "Show UPI QR"}
                      </button>
                    )}
                  </div>

                  {showUpiQr && (upiQrDataUrl || restaurantPaymentQrDataUrl) && (
                    <div className="flex flex-col items-center rounded-xl bg-white p-3 text-center shadow-xs">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={upiQrDataUrl || restaurantPaymentQrDataUrl || ""}
                        alt="UPI Payment QR"
                        className="h-44 w-44 rounded-lg border border-slate-200 object-contain"
                      />
                      <p className="mt-2 text-xs font-bold text-slate-900">
                        Scan to pay {formatPaiseToInr(grandTotalPaise)}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        PhonePe • GPay • Paytm • BHIM
                      </p>
                    </div>
                  )}

                  <input
                    type="text"
                    value={paymentReference}
                    onChange={(e) => setPaymentReference(e.target.value)}
                    placeholder="UTR / Ref # (optional, verify on Soundbox)"
                    className="w-full rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 font-mono text-[11px] outline-none focus:border-emerald-700"
                  />
                </div>
              )}

              {error && (
                <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </p>
              )}

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  disabled={submitting || cartEntries.length === 0}
                  onClick={() => void submitOrder(false)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white py-2.5 text-xs font-bold text-slate-900 hover:bg-slate-50 disabled:opacity-50"
                >
                  <ChefHat className="h-4 w-4 text-amber-600" />
                  Fire KOT
                </button>
                <button
                  type="button"
                  disabled={submitting || cartEntries.length === 0}
                  onClick={() => void submitOrder(true)}
                  className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 py-2.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Settle &amp; Bill
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bill No / KOT Search Modal */}
      {showBillSearch && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 print:hidden">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Search Bill / Invoice No.</h3>
              <button
                type="button"
                onClick={() => setShowBillSearch(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void runBillSearch(billQuery);
              }}
              className="mt-3 flex gap-2"
            >
              <input
                type="search"
                value={billQuery}
                onChange={(e) => setBillQuery(e.target.value)}
                placeholder="Enter INV-... or guest name"
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
              />
              <button
                type="submit"
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white"
              >
                {searchingBills ? "..." : "Search"}
              </button>
            </form>
            <div className="mt-4 max-h-80 space-y-2 overflow-y-auto">
              {searchedBills.length === 0 ? (
                <p className="py-6 text-center text-xs text-slate-400">
                  {searchingBills ? "Searching bills..." : "No matching bills found."}
                </p>
              ) : (
                searchedBills.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => {
                      setReceipt({
                        orderId: b.id,
                        invoiceNumber: b.invoiceNumber ?? "INV-POS",
                        guestName: b.guestName,
                        orderType: b.orderType,
                        tableLabel: b.tableLabel,
                        paymentMethod: b.paymentMethod,
                        paymentReference: b.paymentReference,
                        subtotalPaise: b.subtotalPaise,
                        taxPaise: b.taxPaise,
                        discountPaise: b.discountPaise,
                        totalPaise: b.totalPaise,
                        items: b.items,
                      });
                      setShowBillSearch(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs hover:bg-emerald-50/50"
                  >
                    <div>
                      <p className="font-bold text-slate-900">
                        {b.invoiceNumber ?? b.id.slice(0, 8)} • {b.guestName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {b.tableLabel} • {b.paymentMethod} • {b.status}
                      </p>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {formatPaiseToInr(b.totalPaise)}
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Printable Receipt Modal / Section */}
      {receipt && (
        <div className="mx-auto max-w-sm rounded-2xl border border-slate-300 bg-white p-6 font-mono text-xs shadow-sm">
          <div className="text-center">
            <p className="text-sm font-bold uppercase">{restaurantName}</p>
            {restaurantAddress && <p className="text-[11px] text-slate-600">{restaurantAddress}</p>}
            {restaurantPhone && <p className="text-[11px] text-slate-600">Ph: {restaurantPhone}</p>}
            {restaurantGstNumber && (
              <p className="text-[11px] font-semibold text-slate-700">GSTIN: {restaurantGstNumber}</p>
            )}
            <p className="mt-1 text-slate-500">Tax Invoice • {receipt.invoiceNumber}</p>
            <p className="mt-1 text-slate-600">
              {receipt.tableLabel} • {receipt.guestName}
            </p>
          </div>
          <div className="my-3 border-y border-dashed border-slate-300 py-2 space-y-1">
            {receipt.items.map((i, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {i.quantity}x {i.name}
                </span>
                <span>{formatPaiseToInr(i.unitPaise * i.quantity)}</span>
              </div>
            ))}
          </div>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>{formatPaiseToInr(receipt.subtotalPaise)}</span>
            </div>
            {receipt.discountPaise > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatPaiseToInr(receipt.discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>GST (5%)</span>
              <span>{formatPaiseToInr(receipt.taxPaise)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-1 text-sm font-bold">
              <span>Total ({receipt.paymentMethod})</span>
              <span>{formatPaiseToInr(receipt.totalPaise)}</span>
            </div>
            {receipt.paymentReference && (
              <div className="flex justify-between text-[11px] text-slate-600">
                <span>UTR / Ref</span>
                <span>{receipt.paymentReference}</span>
              </div>
            )}
          </div>
          <div className="mt-4 flex flex-wrap gap-2 print:hidden">
            <a
              href={`/track/${receipt.orderId}`}
              target="_blank"
              rel="noreferrer"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-800 py-2 font-sans text-xs font-semibold text-white hover:bg-emerald-900"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Live Tracker
            </a>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 font-sans text-xs font-semibold text-white"
            >
              <Printer className="h-3.5 w-3.5" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={() => setReceipt(null)}
              className="rounded-xl border border-slate-300 px-3 py-2 font-sans text-xs font-semibold text-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
