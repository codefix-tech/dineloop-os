"use client";

import { useState } from "react";
import { Wallet, ArrowDownCircle, ArrowUpCircle, Banknote } from "lucide-react";
import { formatPaiseToInr } from "@/lib/currency";

type EntryType = "CASH_IN" | "EXPENSE" | "WITHDRAWAL";

export interface CashEntryRow {
  id: string;
  type: EntryType;
  amountPaise: number;
  category: string;
  note: string | null;
  createdAt: string;
}

export interface CashSummary {
  cashSalesPaise: number;
  upiSalesPaise: number;
  cardSalesPaise: number;
  cashInPaise: number;
  expensePaise: number;
  withdrawalPaise: number;
  expectedCashInDrawerPaise: number;
}

export function CashDrawer({
  initialSummary,
  initialEntries,
}: {
  initialSummary: CashSummary;
  initialEntries: CashEntryRow[];
}) {
  const [summary, setSummary] = useState<CashSummary>(initialSummary);
  const [entries, setEntries] = useState<CashEntryRow[]>(initialEntries);
  const [type, setType] = useState<EntryType>("EXPENSE");
  const [amountRupees, setAmountRupees] = useState("");
  const [category, setCategory] = useState("Supplies");
  const [note, setNote] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const res = await fetch("/api/dashboard/cash");
    if (res.ok) {
      const data = (await res.json()) as {
        summary: CashSummary;
        entries: CashEntryRow[];
      };
      setSummary(data.summary);
      setEntries(data.entries);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const num = Number(amountRupees);
    if (!Number.isFinite(num) || num <= 0) {
      setError("Enter a valid amount greater than ₹0");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/dashboard/cash", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type,
          amountRupees: num,
          category,
          note: note.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not save entry");
        return;
      }
      setAmountRupees("");
      setNote("");
      await refresh();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-emerald-700">
            <Wallet className="h-4 w-4" />
            Expected Cash in Drawer
          </div>
          <p className="mt-2 text-2xl font-extrabold text-emerald-950">
            {formatPaiseToInr(summary.expectedCashInDrawerPaise)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500">
            <Banknote className="h-4 w-4 text-emerald-600" />
            Cash Sales Today
          </div>
          <p className="mt-2 text-2xl font-extrabold text-slate-900">
            {formatPaiseToInr(summary.cashSalesPaise)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">UPI / Card Sales</p>
          <p className="mt-2 text-2xl font-extrabold text-emerald-900">
            {formatPaiseToInr(summary.upiSalesPaise + summary.cardSalesPaise)}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs font-bold uppercase text-slate-500">Expenses &amp; Withdrawals</p>
          <p className="mt-2 text-2xl font-extrabold text-rose-600">
            -{formatPaiseToInr(summary.expensePaise + summary.withdrawalPaise)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-5"
        >
          <h2 className="text-base font-bold text-slate-900">Add Cash Entry</h2>

          <div className="grid grid-cols-3 gap-1.5">
            {(
              [
                { id: "EXPENSE", label: "Expense" },
                { id: "CASH_IN", label: "Cash In" },
                { id: "WITHDRAWAL", label: "Withdraw" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setType(opt.id)}
                className={`rounded-xl border py-2 text-xs font-bold transition ${
                  type === opt.id
                    ? "border-slate-900 bg-slate-900 text-white"
                    : "border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-slate-600">Amount (₹)</label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                placeholder="500"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Category</label>
              <input
                type="text"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Milk, Gas, Float"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
              />
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-600">Note (optional)</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Vendor name or reason"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
            />
          </div>

          {error && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-emerald-800 py-2.5 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
          >
            {submitting ? "Saving..." : "Record Entry"}
          </button>
        </form>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs lg:col-span-7">
          <h2 className="text-base font-bold text-slate-900">Today&apos;s Ledger ({entries.length})</h2>
          {entries.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-400">
              No cash in/out or expense entries recorded today.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {entries.map((entry) => {
                const isIn = entry.type === "CASH_IN";
                return (
                  <li key={entry.id} className="flex items-center justify-between py-3 text-sm">
                    <div className="flex items-center gap-3">
                      {isIn ? (
                        <ArrowDownCircle className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <ArrowUpCircle className="h-5 w-5 text-rose-500" />
                      )}
                      <div>
                        <p className="font-semibold text-slate-900">
                          {entry.category}{" "}
                          <span className="text-[11px] font-medium text-slate-400">
                            • {entry.type.replace("_", " ")}
                          </span>
                        </p>
                        {entry.note && <p className="text-xs text-slate-500">{entry.note}</p>}
                      </div>
                    </div>
                    <span
                      className={`font-bold ${isIn ? "text-emerald-700" : "text-rose-600"}`}
                    >
                      {isIn ? "+" : "-"}
                      {formatPaiseToInr(entry.amountPaise)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
