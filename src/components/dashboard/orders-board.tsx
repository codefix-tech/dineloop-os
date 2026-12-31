"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import {
  ChefHat,
  CheckCircle2,
  RefreshCw,
  Clock,
  Printer,
  Bike,
  MapPin,
  Copy,
  Check,
  ExternalLink,
  ArrowRightLeft,
  UserPlus,
  SlidersHorizontal,
  History,
  Volume2,
  VolumeX,
} from "lucide-react";
import { formatPaiseToInr } from "@/lib/currency";
import {
  loadOrderSoundSettings,
  saveOrderSoundSettings,
  playNewOrderSound,
  unlockOrderAudio,
} from "@/lib/sound";
import { OrderHistoryPanel } from "@/components/dashboard/order-history-panel";
import {
  PrinterSettingsModal,
  type PrinterSettings,
  getDefaultPrinterSettings,
  loadPrinterSettings,
  resolveFontFamilyCss,
} from "@/components/dashboard/printer-settings-modal";

type OrderStatus =
  | "PENDING"
  | "PREPARING"
  | "READY"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "SERVED"
  | "CANCELLED";

export interface KotOrder {
  id: string;
  invoiceNumber?: string | null;
  orderType?: "DINE_IN" | "TAKEAWAY" | "DELIVERY";
  guestName: string;
  customerPhone?: string | null;
  deliveryAddress?: string | null;
  deliveryBoyName?: string | null;
  deliveryBoyPhone?: string | null;
  estimatedMinutes?: number | null;
  status: OrderStatus;
  subtotalPaise?: number;
  taxPaise?: number;
  totalPaise: number;
  discountPaise: number;
  couponCode: string | null;
  notes: string | null;
  createdAt: string;
  items: Array<{ id: string; name: string; quantity: number; unitPaise?: number }>;
  tableSession: { table: { label: string } | null };
}

export interface OpenTableSession {
  id: string;
  openedAt: string;
  table: { id?: string; label: string } | null;
  orders: Array<{ totalPaise: number }>;
}

export interface RiderOption {
  id: string;
  name: string;
  phone: string;
}

export interface TableOption {
  id: string;
  label: string;
}

function getNextAction(order: KotOrder): { label: string; next: OrderStatus } | null {
  if (order.status === "PENDING") return { label: "Start Preparing", next: "PREPARING" };
  if (order.status === "PREPARING") return { label: "Mark Ready", next: "READY" };
  if (order.status === "READY") {
    return order.orderType === "DELIVERY"
      ? { label: "Dispatch Rider", next: "OUT_FOR_DELIVERY" }
      : { label: "Mark Served", next: "SERVED" };
  }
  if (order.status === "OUT_FOR_DELIVERY") {
    return { label: "Mark Delivered", next: "DELIVERED" };
  }
  return null;
}

function getElapsedMinutes(isoDate: string, nowMs: number): number {
  return Math.max(0, Math.floor((nowMs - new Date(isoDate).getTime()) / 60_000));
}

export interface BillPrintConfig {
  name: string;
  slug?: string;
  address: string | null;
  phone: string | null;
  gstNumber: string | null;
  gstPercent?: number;
  logoDataUrl: string | null;
  billPaperWidth: string;
  billFooterText: string | null;
  printerName: string | null;
}

export function OrdersBoard({
  initialOrders,
  initialSessions,
  tables = [],
  initialRiders = [],
  restaurant,
}: {
  initialOrders: KotOrder[];
  initialSessions: OpenTableSession[];
  tables?: TableOption[];
  initialRiders?: RiderOption[];
  restaurant?: BillPrintConfig;
}) {
  const [orders, setOrders] = useState<KotOrder[]>(initialOrders);
  const [sessions, setSessions] = useState<OpenTableSession[]>(initialSessions);
  const [riders, setRiders] = useState<RiderOption[]>(initialRiders);
  const [refreshing, setRefreshing] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [settleMethod, setSettleMethod] = useState<Record<string, "UPI" | "CASH" | "CARD">>({});
  const [shiftTarget, setShiftTarget] = useState<Record<string, string>>({});
  const [riderDraft, setRiderDraft] = useState<
    Record<string, { name: string; phone: string }>
  >({});
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [newRiderName, setNewRiderName] = useState("");
  const [newRiderPhone, setNewRiderPhone] = useState("");
  const [showAddRider, setShowAddRider] = useState(false);
  const [autoPrint, setAutoPrint] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [printOrder, setPrintOrder] = useState<KotOrder | null>(null);
  const [billQrUrl, setBillQrUrl] = useState<string | null>(null);
  const [showPrinterSettings, setShowPrinterSettings] = useState(false);
  const [printerSettings, setPrinterSettings] = useState<PrinterSettings>(() =>
    getDefaultPrinterSettings(restaurant?.billPaperWidth),
  );
  const [settlingSessionId, setSettlingSessionId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"live" | "history">("live");
  const seenOrderIdsRef = useRef<Set<string>>(new Set(initialOrders.map((o) => o.id)));

  useEffect(() => {
    try {
      setAutoPrint(localStorage.getItem("dineloop_auto_print") === "1");
      setSoundEnabled(loadOrderSoundSettings().enabled);
    } catch {
      // Ignore storage errors
    }
    setPrinterSettings(loadPrinterSettings(restaurant?.billPaperWidth));
    const onFirstInteraction = () => unlockOrderAudio();
    window.addEventListener("pointerdown", onFirstInteraction, { once: true });
    return () => window.removeEventListener("pointerdown", onFirstInteraction);
  }, [restaurant?.billPaperWidth]);

  useEffect(() => {
    if (!restaurant?.slug) return;
    const url = `${window.location.origin}/r/${restaurant.slug}`;
    QRCode.toDataURL(url, { width: 180, margin: 1 })
      .then(setBillQrUrl)
      .catch(() => setBillQrUrl(null));
  }, [restaurant?.slug]);

  const triggerThermalPrint = useCallback((order: KotOrder) => {
    setPrintOrder(order);
    setTimeout(() => {
      window.print();
    }, 150);
  }, []);

  function toggleAutoPrint() {
    setAutoPrint((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("dineloop_auto_print", next ? "1" : "0");
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }

  function toggleSound() {
    setSoundEnabled((prev) => {
      const next = !prev;
      const current = loadOrderSoundSettings();
      const updated = { ...current, enabled: next };
      saveOrderSoundSettings(updated);
      if (next) {
        unlockOrderAudio();
        playNewOrderSound(updated);
      }
      return next;
    });
  }

  const refresh = useCallback(async () => {
    setRefreshing(true);
    try {
      const res = await fetch("/api/dashboard/orders");
      if (res.ok) {
        const data = (await res.json()) as {
          orders: KotOrder[];
          openSessions: OpenTableSession[];
        };
        const newlyArrived = data.orders.filter(
          (o) => !seenOrderIdsRef.current.has(o.id),
        );
        for (const o of data.orders) {
          seenOrderIdsRef.current.add(o.id);
        }
        setOrders(data.orders);
        setSessions(data.openSessions);
        setNowMs(Date.now());

        if (soundEnabled && newlyArrived.some((o) => o.status === "PENDING")) {
          playNewOrderSound();
        }

        if (autoPrint) {
          const newestPending = newlyArrived.find((o) => o.status === "PENDING");
          if (newestPending) {
            triggerThermalPrint(newestPending);
          }
        }
      }
    } finally {
      setRefreshing(false);
    }
  }, [autoPrint, soundEnabled, triggerThermalPrint]);

  useEffect(() => {
    const timer = setInterval(() => void refresh(), 6000);
    const clock = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => {
      clearInterval(timer);
      clearInterval(clock);
    };
  }, [refresh]);

  async function updateStatus(orderId: string, status: OrderStatus) {
    const draft = riderDraft[orderId];
    const payload: Record<string, unknown> = { status };
    if (status === "OUT_FOR_DELIVERY" && draft) {
      if (draft.name.trim()) payload.deliveryBoyName = draft.name.trim();
      if (draft.phone.trim()) payload.deliveryBoyPhone = draft.phone.trim();
    }

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status,
              ...(draft?.name.trim() ? { deliveryBoyName: draft.name.trim() } : {}),
              ...(draft?.phone.trim() ? { deliveryBoyPhone: draft.phone.trim() } : {}),
            }
          : o,
      ),
    );
    await fetch(`/api/dashboard/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
  }

  async function saveRiderInfo(orderId: string) {
    const draft = riderDraft[orderId];
    if (!draft) return;
    await fetch(`/api/dashboard/orders/${orderId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deliveryBoyName: draft.name.trim(),
        deliveryBoyPhone: draft.phone.trim(),
      }),
    });
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              deliveryBoyName: draft.name.trim() || null,
              deliveryBoyPhone: draft.phone.trim() || null,
            }
          : o,
      ),
    );
  }

  function copyTrackingLink(orderId: string, kind: "track" | "rider" = "track") {
    const url = `${window.location.origin}/${kind}/${orderId}`;
    void navigator.clipboard.writeText(url);
    const key = `${kind}-${orderId}`;
    setCopiedId(key);
    setTimeout(() => setCopiedId((prev) => (prev === key ? null : prev)), 2000);
  }

  async function closeTableSession(sessionId: string) {
    const paymentMethod = settleMethod[sessionId] ?? "UPI";
    setActionError(null);
    setSettlingSessionId(sessionId);
    try {
      const res = await fetch(`/api/dashboard/table-sessions/${sessionId}/close`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentMethod }),
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setActionError(err?.error || "Could not settle & close this table. Please try again.");
        return;
      }
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      await refresh();
    } catch {
      setActionError("Network error while closing table session.");
    } finally {
      setSettlingSessionId(null);
    }
  }

  async function shiftTableSession(sessionId: string) {
    const targetTableId = shiftTarget[sessionId];
    if (!targetTableId) return;
    setActionError(null);
    const res = await fetch(`/api/dashboard/table-sessions/${sessionId}/move`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetTableId }),
    });
    if (res.ok) {
      await refresh();
    } else {
      const err = (await res.json().catch(() => null)) as { error?: string } | null;
      setActionError(err?.error || "Could not shift table.");
    }
  }

  function handleTestPrint() {
    const sampleOrder: KotOrder = {
      id: "SAMPLETEST",
      invoiceNumber: "INV-TEST-01",
      orderType: "DINE_IN",
      guestName: "Sample Guest",
      customerPhone: "+91 98765 43210",
      status: "PENDING",
      subtotalPaise: 34800,
      taxPaise: 1740,
      totalPaise: 36540,
      discountPaise: 0,
      couponCode: null,
      notes: null,
      createdAt: new Date().toISOString(),
      tableSession: { table: { label: "T1" } },
      items: [
        { id: "sample-1", name: "Masala Lemonade", quantity: 1, unitPaise: 9900 },
        { id: "sample-2", name: "Chicken Biryani", quantity: 1, unitPaise: 24900 },
      ],
    };
    triggerThermalPrint(sampleOrder);
  }

  async function addSavedRider(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch("/api/dashboard/delivery-boys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newRiderName, phone: newRiderPhone }),
    });
    if (res.ok) {
      const data = (await res.json()) as { rider: RiderOption };
      setRiders((prev) => [...prev, data.rider]);
      setNewRiderName("");
      setNewRiderPhone("");
      setShowAddRider(false);
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Kitchen Display (KDS) &amp; Table Bills</h1>
          <p className="text-sm text-slate-500">
            Live prep timers, kitchen tickets, and multi-mode table bill settlement.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={toggleSound}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              soundEnabled
                ? "border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100"
                : "border-slate-300 bg-white text-slate-500 hover:bg-slate-100"
            }`}
            title="Play speaker chime when a new order arrives"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5" />
            ) : (
              <VolumeX className="h-3.5 w-3.5" />
            )}
            Order Sound: {soundEnabled ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={toggleAutoPrint}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              autoPrint
                ? "border-emerald-700 bg-emerald-800 text-white"
                : "border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            <Printer className="h-3.5 w-3.5" />
            Auto-Print Bills: {autoPrint ? "ON" : "OFF"}
          </button>
          <button
            type="button"
            onClick={() => setShowPrinterSettings(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Printer Settings
          </button>
          <button
            type="button"
            onClick={() => {
              setPrintOrder(null);
              setTimeout(() => window.print(), 50);
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <Printer className="h-3.5 w-3.5" />
            Print KOTs
          </button>
          <button
            type="button"
            onClick={() => void refresh()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        </div>
      </div>

      {actionError && (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-medium text-red-800 print:hidden">
          <span>{actionError}</span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="font-bold text-red-700 hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <PrinterSettingsModal
        open={showPrinterSettings}
        settings={printerSettings}
        onChange={setPrinterSettings}
        onClose={() => setShowPrinterSettings(false)}
        onTestPrint={handleTestPrint}
      />

      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-3 print:hidden">
        <button
          type="button"
          onClick={() => setActiveTab("live")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "live"
              ? "bg-emerald-800 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          <ChefHat className="h-3.5 w-3.5" />
          Live Orders &amp; Tables ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("history")}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
            activeTab === "history"
              ? "bg-emerald-800 text-white shadow-xs"
              : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          }`}
        >
          <History className="h-3.5 w-3.5" />
          Order History (Date-by-Date)
        </button>
      </div>

      {activeTab === "live" && sessions.length > 0 && (
        <section className="space-y-3 print:hidden">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Open Table Bills ({sessions.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {sessions.map((s) => {
              const bill = s.orders.reduce((sum, o) => sum + o.totalPaise, 0);
              const method = settleMethod[s.id] ?? "UPI";
              return (
                <div
                  key={s.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                >
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-900">{s.table?.label ?? "Walk-In"}</p>
                    <p className="text-sm font-bold text-slate-900">{formatPaiseToInr(bill)}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={method}
                      onChange={(e) =>
                        setSettleMethod((prev) => ({
                          ...prev,
                          [s.id]: e.target.value as "UPI" | "CASH" | "CARD",
                        }))
                      }
                      className="rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 outline-none"
                    >
                      <option value="UPI">UPI</option>
                      <option value="CASH">Cash</option>
                      <option value="CARD">Card</option>
                    </select>
                    <button
                      type="button"
                      disabled={settlingSessionId === s.id}
                      onClick={() => void closeTableSession(s.id)}
                      className="ml-auto inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {settlingSessionId === s.id ? "Closing..." : "Settle & Close"}
                    </button>
                  </div>

                  {tables.length > 1 && (
                    <div className="flex items-center gap-1.5 border-t border-slate-100 pt-2">
                      <select
                        value={shiftTarget[s.id] ?? ""}
                        onChange={(e) =>
                          setShiftTarget((prev) => ({ ...prev, [s.id]: e.target.value }))
                        }
                        className="flex-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 outline-none"
                      >
                        <option value="">Shift / merge table...</option>
                        {tables
                          .filter((t) => t.label !== s.table?.label)
                          .map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.label}
                            </option>
                          ))}
                      </select>
                      <button
                        type="button"
                        disabled={!shiftTarget[s.id]}
                        onClick={() => void shiftTableSession(s.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 disabled:opacity-40"
                      >
                        <ArrowRightLeft className="h-3 w-3" />
                        Shift
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Dedicated 80mm / 58mm Thermal Receipt (shown only when printing a single bill) */}
      {printOrder && (
        <div className="hidden print:block">
          <style>{`@page { size: ${printerSettings.paperWidth} auto; margin: 0mm; }`}</style>
          <div
            className="box-border bg-white leading-snug text-black"
            style={{
              width: `${printerSettings.mainWidthPx}px`,
              maxWidth: "100%",
              paddingTop: `${printerSettings.outerTopPx}px`,
              paddingRight: `${printerSettings.outerRightPx}px`,
              paddingBottom: `${printerSettings.outerBottomPx}px`,
              paddingLeft: `${printerSettings.outerLeftPx}px`,
              fontFamily: resolveFontFamilyCss(printerSettings.fontFamily),
              zoom: printerSettings.scalePercent / 100,
            }}
          >
            <div className="border-b border-black pb-2 text-center">
              <p
                className="font-extrabold uppercase tracking-wide"
                style={{ fontSize: `${printerSettings.restaurantNameFontSize}px` }}
              >
                {restaurant?.name || "Restaurant Bill"}
              </p>
              {printerSettings.headerText.trim() ? (
                <p
                  className="mt-0.5 leading-tight"
                  style={{ fontSize: `${printerSettings.headerFooterFontSize}px` }}
                >
                  {printerSettings.headerText}
                </p>
              ) : (
                <>
                  {restaurant?.address && (
                    <p
                      className="mt-0.5 leading-tight"
                      style={{ fontSize: `${printerSettings.headerFooterFontSize}px` }}
                    >
                      {restaurant.address}
                    </p>
                  )}
                  {restaurant?.phone && (
                    <p style={{ fontSize: `${printerSettings.headerFooterFontSize}px` }}>
                      Ph: {restaurant.phone}
                    </p>
                  )}
                </>
              )}
              {restaurant?.gstNumber && (
                <p style={{ fontSize: `${printerSettings.headerFooterFontSize}px` }}>
                  GSTIN: {restaurant.gstNumber}
                </p>
              )}
            </div>

            {printerSettings.showCustomerInfo && (
              <div
                className="border-b border-black py-1.5"
                style={{ fontSize: `${printerSettings.metaFontSize}px` }}
              >
                <p>
                  <span className="font-semibold">Name:</span> {printOrder.guestName}
                </p>
                {printOrder.customerPhone && (
                  <p>
                    <span className="font-semibold">Phone:</span> {printOrder.customerPhone}
                  </p>
                )}
              </div>
            )}

            <div
              className="grid grid-cols-2 gap-x-2 border-b border-black py-1.5"
              style={{ fontSize: `${printerSettings.metaFontSize}px` }}
            >
              <div>
                <p>
                  Date:{" "}
                  {new Date(printOrder.createdAt).toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "2-digit",
                    year: "2-digit",
                  })}
                </p>
                <p>
                  {new Date(printOrder.createdAt).toLocaleTimeString("en-IN", {
                    hour: "2-digit",
                    minute: "2-digit",
                    hour12: false,
                  })}
                </p>
                <p className="mt-0.5 font-bold">
                  Token No.: {printOrder.id.slice(-4).toUpperCase()}
                </p>
              </div>
              <div className="text-right">
                <p className="font-bold">
                  {printOrder.tableSession?.table?.label
                    ? `Dine In: ${printOrder.tableSession.table.label}`
                    : printOrder.orderType === "DELIVERY"
                      ? "Home Delivery"
                      : "Takeaway"}
                </p>
                <p className="break-all">
                  Bill No.:{" "}
                  {printOrder.invoiceNumber || printOrder.id.slice(-5).toUpperCase()}
                </p>
              </div>
            </div>

            <table
              className="w-full table-fixed border-collapse tabular-nums"
              style={{ fontSize: `${printerSettings.itemFontSize}px` }}
            >
              <colgroup>
                <col style={{ width: "42%" }} />
                <col style={{ width: "14%" }} />
                <col style={{ width: "21%" }} />
                <col style={{ width: "23%" }} />
              </colgroup>
              <thead>
                <tr className="border-b border-black text-left font-bold">
                  <th className="py-1 pr-1">Item</th>
                  <th className="py-1 text-right">Qty.</th>
                  <th className="py-1 text-right">Price</th>
                  <th className="py-1 pl-1 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="border-b border-black">
                {printOrder.items.map((item) => {
                  const unit = item.unitPaise ?? 0;
                  const lineTotal = unit * item.quantity;
                  return (
                    <tr key={item.id} className="align-top">
                      <td className="break-words py-1 pr-1 font-medium">{item.name}</td>
                      <td className="py-1 text-right">{item.quantity}</td>
                      <td className="py-1 text-right">
                        {unit > 0 ? (unit / 100).toFixed(2) : "-"}
                      </td>
                      <td className="py-1 pl-1 text-right">
                        {lineTotal > 0 ? (lineTotal / 100).toFixed(2) : "-"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {printOrder.notes && (
              <p
                className="border-b border-black py-1 italic"
                style={{ fontSize: `${printerSettings.itemFontSize}px` }}
              >
                Note: {printOrder.notes}
              </p>
            )}

            <div
              className="space-y-0.5 border-b border-black py-1.5 tabular-nums"
              style={{ fontSize: `${printerSettings.metaFontSize}px` }}
            >
              <div className="flex justify-between">
                <span>
                  Total Qty:{" "}
                  {printOrder.items.reduce((sum, item) => sum + item.quantity, 0)}
                </span>
                <span>
                  Sub Total{" "}
                  {(
                    (printOrder.subtotalPaise ??
                      printOrder.totalPaise + printOrder.discountPaise) / 100
                  ).toFixed(2)}
                </span>
              </div>
              {printOrder.discountPaise > 0 && (
                <div className="flex justify-between">
                  <span>Discount ({printOrder.couponCode || "PROMO"})</span>
                  <span>-{(printOrder.discountPaise / 100).toFixed(2)}</span>
                </div>
              )}
              {(printOrder.taxPaise ?? 0) > 0 && (
                <div className="flex justify-between">
                  <span>GST ({restaurant?.gstPercent ?? 5}%)</span>
                  <span>{((printOrder.taxPaise ?? 0) / 100).toFixed(2)}</span>
                </div>
              )}
            </div>

            <div
              className="border-b border-black py-1.5 text-right font-extrabold tabular-nums"
              style={{ fontSize: `${printerSettings.grandTotalFontSize}px` }}
            >
              Grand Total ₹{(printOrder.totalPaise / 100).toFixed(2)}
            </div>

            <div className="pt-2 text-center">
              <p
                className="font-semibold"
                style={{ fontSize: `${printerSettings.headerFooterFontSize}px` }}
              >
                {printerSettings.footerText.trim() ||
                  restaurant?.billFooterText ||
                  "Thanks For Your Visit."}
              </p>
              {printerSettings.showQrCode && billQrUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={billQrUrl}
                  alt="Scan for menu & offers"
                  className="mx-auto mt-2 h-24 w-24 object-contain"
                />
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === "history" ? (
        <OrderHistoryPanel onReprint={triggerThermalPrint} />
      ) : (
      <section className={`space-y-3 ${printOrder ? "print:hidden" : ""}`}>
        <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Kitchen Order Tickets ({orders.length})
        </h2>
        {orders.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            <ChefHat className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2">No active kitchen orders right now.</p>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {orders.map((order) => {
              const action = getNextAction(order);
              const isDelivery = order.orderType === "DELIVERY";
              const mins = getElapsedMinutes(order.createdAt, nowMs);
              const timerColor =
                order.status === "SERVED" || order.status === "DELIVERED"
                  ? "bg-slate-100 text-slate-600"
                  : mins >= 15
                    ? "bg-red-100 text-red-700"
                    : mins >= 10
                      ? "bg-amber-100 text-amber-800"
                      : "bg-emerald-50 text-emerald-700";
              const draft = riderDraft[order.id] ?? {
                name: order.deliveryBoyName ?? "",
                phone: order.deliveryBoyPhone ?? "",
              };

              return (
                <div
                  key={order.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-xs break-inside-avoid"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold text-white ${
                          isDelivery ? "bg-emerald-800" : "bg-slate-900"
                        }`}
                      >
                        {isDelivery && <Bike className="h-3 w-3" />}
                        {isDelivery
                          ? "DELIVERY"
                          : order.tableSession.table?.label ?? "Walk-In"}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${timerColor}`}
                      >
                        <Clock className="h-3 w-3" />
                        {mins}m
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          order.status === "SERVED" || order.status === "DELIVERED"
                            ? "bg-emerald-50 text-emerald-700"
                            : order.status === "OUT_FOR_DELIVERY"
                              ? "bg-emerald-50 text-emerald-700"
                              : order.status === "READY"
                                ? "bg-emerald-50 text-emerald-900"
                                : "bg-amber-50 text-amber-800"
                        }`}
                      >
                        {order.status.replaceAll("_", " ")}
                      </span>
                    </div>

                    <p className="mt-2.5 text-sm font-semibold text-slate-900">
                      Guest: {order.guestName}
                    </p>

                    {isDelivery && order.deliveryAddress && (
                      <p className="mt-1 flex items-start gap-1 text-xs text-slate-600">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                        <span>{order.deliveryAddress}</span>
                      </p>
                    )}

                    <ul className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-sm text-slate-700">
                      {order.items.map((item) => (
                        <li key={item.id} className="flex justify-between">
                          <span>
                            <strong>{item.quantity}x</strong> {item.name}
                          </span>
                        </li>
                      ))}
                    </ul>

                    {order.notes && (
                      <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-xs text-slate-600">
                        Note: {order.notes}
                      </p>
                    )}
                    {order.couponCode && (
                      <p className="mt-2 text-xs font-medium text-emerald-700">
                        Coupon {order.couponCode} (-{formatPaiseToInr(order.discountPaise)})
                      </p>
                    )}

                    {isDelivery && order.status !== "DELIVERED" && order.status !== "CANCELLED" && (
                      <div className="mt-3 space-y-1.5 rounded-xl border border-emerald-100 bg-emerald-50/50 p-2.5 print:hidden">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                            Assign Rider
                          </p>
                          <button
                            type="button"
                            onClick={() => setShowAddRider((v) => !v)}
                            className="inline-flex items-center gap-0.5 text-[10px] font-bold text-emerald-900 hover:underline"
                          >
                            <UserPlus className="h-3 w-3" />
                            Save Rider
                          </button>
                        </div>

                        {showAddRider && (
                          <form onSubmit={addSavedRider} className="grid grid-cols-2 gap-1 rounded-lg bg-white p-1.5">
                            <input
                              type="text"
                              required
                              value={newRiderName}
                              onChange={(e) => setNewRiderName(e.target.value)}
                              placeholder="New name"
                              className="rounded border border-slate-200 px-1.5 py-1 text-[10px]"
                            />
                            <input
                              type="tel"
                              required
                              value={newRiderPhone}
                              onChange={(e) => setNewRiderPhone(e.target.value)}
                              placeholder="Phone"
                              className="rounded border border-slate-200 px-1.5 py-1 text-[10px]"
                            />
                            <button
                              type="submit"
                              className="col-span-2 rounded bg-emerald-800 py-1 text-[10px] font-bold text-white"
                            >
                              Add to Dropdown
                            </button>
                          </form>
                        )}

                        {riders.length > 0 && (
                          <select
                            value=""
                            onChange={(e) => {
                              const picked = riders.find((r) => r.id === e.target.value);
                              if (picked) {
                                setRiderDraft((prev) => ({
                                  ...prev,
                                  [order.id]: { name: picked.name, phone: picked.phone },
                                }));
                              }
                            }}
                            className="w-full rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 outline-none"
                          >
                            <option value="">Pick saved delivery rider...</option>
                            {riders.map((r) => (
                              <option key={r.id} value={r.id}>
                                {r.name} ({r.phone})
                              </option>
                            ))}
                          </select>
                        )}

                        <div className="grid grid-cols-2 gap-1.5">
                          <input
                            type="text"
                            value={draft.name}
                            onChange={(e) =>
                              setRiderDraft((prev) => ({
                                ...prev,
                                [order.id]: { ...draft, name: e.target.value },
                              }))
                            }
                            placeholder="Rider name"
                            className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] outline-none"
                          />
                          <input
                            type="tel"
                            value={draft.phone}
                            onChange={(e) =>
                              setRiderDraft((prev) => ({
                                ...prev,
                                [order.id]: { ...draft, phone: e.target.value },
                              }))
                            }
                            placeholder="Rider phone"
                            className="rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] outline-none"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                          <button
                            type="button"
                            onClick={() => void saveRiderInfo(order.id)}
                            className="text-[11px] font-semibold text-emerald-900 hover:underline"
                          >
                            Save Rider
                          </button>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => copyTrackingLink(order.id, "rider")}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 hover:text-emerald-900"
                              title="Send this GPS link to the rider's phone"
                            >
                              {copiedId === `rider-${order.id}` ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Bike className="h-3 w-3" />
                              )}
                              {copiedId === `rider-${order.id}` ? "Rider Link Copied" : "Rider GPS"}
                            </button>
                            <button
                              type="button"
                              onClick={() => copyTrackingLink(order.id, "track")}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 hover:text-slate-900"
                            >
                              {copiedId === `track-${order.id}` ? (
                                <Check className="h-3 w-3 text-emerald-600" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              {copiedId === `track-${order.id}` ? "Copied" : "Copy Link"}
                            </button>
                            <a
                              href={`/track/${order.id}`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-emerald-900 hover:underline"
                            >
                              Track
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3">
                    <span className="font-bold text-slate-900">
                      {formatPaiseToInr(order.totalPaise)}
                    </span>
                    <div className="flex items-center gap-1.5 print:hidden">
                      <button
                        type="button"
                        onClick={() => triggerThermalPrint(order)}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        title="Print 80mm Thermal Bill / KOT"
                      >
                        <Printer className="h-3.5 w-3.5" />
                        Bill
                      </button>
                      {action && (
                        <button
                          type="button"
                          onClick={() => void updateStatus(order.id, action.next)}
                          className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          {action.label}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}
    </div>
  );
}
