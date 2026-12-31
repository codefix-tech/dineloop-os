"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Calendar, History, Printer, RefreshCw, Search } from "lucide-react";
import { formatPaiseToInr } from "@/lib/currency";
import type { KotOrder } from "@/components/dashboard/orders-board";

interface HistoryOrder extends KotOrder {
  paymentMethod?: string | null;
  tableSession: {
    status?: "OPEN" | "CLOSED";
    paymentMethod?: string | null;
    closedAt?: string | null;
    table: { label: string } | null;
  };
}

function toIstDateKey(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(iso));
  const y = parts.find((p) => p.type === "year")?.value ?? "1970";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  const d = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${y}-${m}-${d}`;
}

function formatDateHeading(dateKey: string): string {
  const todayKey = toIstDateKey(new Date().toISOString());
  const yesterdayKey = toIstDateKey(new Date(Date.now() - 86_400_000).toISOString());
  const formatted = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(`${dateKey}T12:00:00+05:30`));

  if (dateKey === todayKey) return `Today — ${formatted}`;
  if (dateKey === yesterdayKey) return `Yesterday — ${formatted}`;
  return formatted;
}

export function OrderHistoryPanel({
  onReprint,
}: {
  onReprint: (order: KotOrder) => void;
}) {
  const [orders, setOrders] = useState<HistoryOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [appliedQuery, setAppliedQuery] = useState("");

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (dateFilter) params.set("date", dateFilter);
      if (appliedQuery.trim()) params.set("q", appliedQuery.trim());
      const res = await fetch(`/api/dashboard/orders/history?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        const err = (await res.json().catch(() => null)) as { error?: string } | null;
        setError(err?.error || "Could not load order history.");
        return;
      }
      const data = (await res.json()) as { orders: HistoryOrder[] };
      setOrders(data.orders);
    } catch {
      setError("Network error while loading order history.");
    } finally {
      setLoading(false);
    }
  }, [dateFilter, appliedQuery]);

  useEffect(() => {
    void fetchHistory();
  }, [fetchHistory]);

  const groupedByDate = useMemo(() => {
    const groups = new Map<string, HistoryOrder[]>();
    for (const order of orders) {
      const key = toIstDateKey(order.createdAt);
      const existing = groups.get(key);
      if (existing) {
        existing.push(order);
      } else {
        groups.set(key, [order]);
      }
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [orders]);

  return (
    <section className="space-y-5 print:hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedQuery(searchInput);
          }}
          className="flex flex-1 flex-wrap items-center gap-2"
        >
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search bill no., guest, phone, or item..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-slate-50 py-2 pr-3 pl-9 text-xs text-slate-800 outline-none focus:border-emerald-700"
            />
          </div>
          <div className="flex items-center gap-1.5">
            <Calendar className="h-4 w-4 text-slate-400" />
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-emerald-700"
            />
            {dateFilter && (
              <button
                type="button"
                onClick={() => setDateFilter("")}
                className="rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                All Dates
              </button>
            )}
          </div>
          <button
            type="submit"
            className="rounded-xl bg-emerald-800 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
          >
            Search
          </button>
        </form>

        <button
          type="button"
          onClick={() => void fetchHistory()}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh History
        </button>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
          {error}
        </div>
      )}

      {loading && orders.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          Loading saved order history...
        </div>
      ) : groupedByDate.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
          <History className="mx-auto h-8 w-8 text-slate-300" />
          <p className="mt-2">No saved orders found for the selected filter.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {groupedByDate.map(([dateKey, dayOrders]) => {
            const validOrders = dayOrders.filter((o) => o.status !== "CANCELLED");
            const dayRevenuePaise = validOrders.reduce((sum, o) => sum + o.totalPaise, 0);
            const dayItemsCount = validOrders.reduce(
              (sum, o) => sum + o.items.reduce((s, item) => s + item.quantity, 0),
              0,
            );

            return (
              <div key={dateKey} className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-emerald-800" />
                    <h3 className="text-sm font-bold text-emerald-950">
                      {formatDateHeading(dateKey)}
                    </h3>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold text-emerald-900">
                    <span>{validOrders.length} orders</span>
                    <span>•</span>
                    <span>{dayItemsCount} items</span>
                    <span>•</span>
                    <span className="rounded-lg bg-emerald-800 px-2.5 py-0.5 text-white">
                      Total: {formatPaiseToInr(dayRevenuePaise)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  {dayOrders.map((order) => {
                    const isSettled =
                      order.tableSession.status === "CLOSED" ||
                      order.status === "DELIVERED";
                    const payMode =
                      order.tableSession.paymentMethod &&
                      order.tableSession.paymentMethod !== "UNPAID"
                        ? order.tableSession.paymentMethod
                        : order.paymentMethod || "UNPAID";

                    return (
                      <div
                        key={order.id}
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                            <div>
                              <p className="text-xs font-bold text-slate-900">
                                Bill:{" "}
                                {order.invoiceNumber || order.id.slice(-5).toUpperCase()}
                                <span className="ml-2 font-medium text-slate-500">
                                  {new Date(order.createdAt).toLocaleTimeString("en-IN", {
                                    timeZone: "Asia/Kolkata",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                    hour12: true,
                                  })}
                                </span>
                              </p>
                              <p className="mt-0.5 text-xs text-slate-600">
                                {order.tableSession.table?.label
                                  ? `Dine In: ${order.tableSession.table.label}`
                                  : order.orderType === "DELIVERY"
                                    ? "Home Delivery"
                                    : "Takeaway"}{" "}
                                • {order.guestName}
                                {order.customerPhone ? ` (${order.customerPhone})` : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                                {payMode}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                  order.status === "CANCELLED"
                                    ? "bg-red-50 text-red-700"
                                    : isSettled
                                      ? "bg-emerald-50 text-emerald-800"
                                      : "bg-amber-50 text-amber-800"
                                }`}
                              >
                                {order.status === "CANCELLED"
                                  ? "CANCELLED"
                                  : isSettled
                                    ? "SETTLED"
                                    : "OPEN"}
                              </span>
                            </div>
                          </div>

                          <ul className="mt-2.5 space-y-1 text-xs text-slate-700">
                            {order.items.map((item) => {
                              const lineTotal = (item.unitPaise ?? 0) * item.quantity;
                              return (
                                <li key={item.id} className="flex justify-between gap-2">
                                  <span>
                                    <strong>{item.quantity}x</strong> {item.name}
                                  </span>
                                  <span className="tabular-nums text-slate-600">
                                    {lineTotal > 0 ? formatPaiseToInr(lineTotal) : "-"}
                                  </span>
                                </li>
                              );
                            })}
                          </ul>
                        </div>

                        <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5">
                          <div className="text-xs">
                            <span className="text-slate-500">Grand Total: </span>
                            <span className="font-extrabold text-slate-900">
                              {formatPaiseToInr(order.totalPaise)}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => onReprint(order)}
                            className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            <Printer className="h-3.5 w-3.5" />
                            Reprint Bill
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
