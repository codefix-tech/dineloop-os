"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { Printer, QrCode, Plus, Trash2, Sparkles, ExternalLink } from "lucide-react";

export interface TableQrItem {
  id: string;
  label: string;
  qrToken: string;
}

type StandeeTheme = "emerald" | "amber" | "midnight";

interface TableQrGridProps {
  restaurantName: string;
  restaurantSlug: string;
  logoDataUrl?: string | null;
  baseUrl: string;
  tables: TableQrItem[];
}

const THEME_STYLES: Record<
  StandeeTheme,
  {
    headerBg: string;
    headerText: string;
    badgeBg: string;
    badgeText: string;
    accentText: string;
    qrDark: string;
  }
> = {
  emerald: {
    headerBg: "bg-emerald-900",
    headerText: "text-white",
    badgeBg: "bg-emerald-50 border-emerald-200",
    badgeText: "text-emerald-900",
    accentText: "text-emerald-800",
    qrDark: "#064e3b",
  },
  amber: {
    headerBg: "bg-amber-700",
    headerText: "text-white",
    badgeBg: "bg-amber-50 border-amber-200",
    badgeText: "text-amber-900",
    accentText: "text-amber-800",
    qrDark: "#78350f",
  },
  midnight: {
    headerBg: "bg-slate-900",
    headerText: "text-white",
    badgeBg: "bg-slate-100 border-slate-300",
    badgeText: "text-slate-900",
    accentText: "text-slate-800",
    qrDark: "#0f172a",
  },
};

export function TableQrGrid({
  restaurantName,
  restaurantSlug,
  logoDataUrl,
  baseUrl,
  tables: initialTables,
}: TableQrGridProps) {
  const router = useRouter();
  const [tables, setTables] = useState<TableQrItem[]>(initialTables);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [newLabel, setNewLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [standeeHook, setStandeeHook] = useState("Scan to Order • Unlock 10% OFF");
  const [theme, setTheme] = useState<StandeeTheme>("emerald");
  const [singlePrintId, setSinglePrintId] = useState<string | null>(null);

  useEffect(() => {
    setTables(initialTables);
  }, [initialTables]);

  useEffect(() => {
    let cancelled = false;
    const qrDark = THEME_STYLES[theme].qrDark;
    async function generateAll() {
      const entries = await Promise.all(
        tables.map(async (t) => {
          const targetUrl = `${baseUrl.replace(/\/$/, "")}/r/${restaurantSlug}?table=${encodeURIComponent(t.qrToken)}`;
          const dataUrl = await QRCode.toDataURL(targetUrl, {
            width: 340,
            margin: 2,
            color: { dark: qrDark, light: "#ffffff" },
          });
          return [t.id, dataUrl] as const;
        }),
      );
      if (!cancelled) {
        setQrMap(Object.fromEntries(entries));
      }
    }
    void generateAll();
    return () => {
      cancelled = true;
    };
  }, [baseUrl, restaurantSlug, tables, theme]);

  async function handleCreateTable(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/dashboard/tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newLabel }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not create table");
        return;
      }
      setTables((prev) => [...prev, data.table]);
      setNewLabel("");
      router.refresh();
    } catch {
      setError("Network error");
    } finally {
      setCreating(false);
    }
  }

  async function handleDeleteTable(id: string) {
    setTables((prev) => prev.filter((t) => t.id !== id));
    await fetch(`/api/dashboard/tables/${id}`, { method: "DELETE" });
    router.refresh();
  }

  function printAllStandees() {
    setSinglePrintId(null);
    setTimeout(() => window.print(), 60);
  }

  function printSingleStandee(tableId: string) {
    setSinglePrintId(tableId);
    setTimeout(() => {
      window.print();
      setTimeout(() => setSinglePrintId(null), 500);
    }, 60);
  }

  const themeStyle = THEME_STYLES[theme];

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5 print:block print:space-y-6">
      <div className="flex shrink-0 flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Branded Table Standees &amp; QRs
          </h1>
          <p className="text-sm text-slate-600">
            Print cut-ready acrylic table tent standees for <strong>{restaurantName}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={printAllStandees}
          className="inline-flex items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-900"
        >
          <Printer className="h-4 w-4" />
          Print All Standees
        </button>
      </div>

      {/* Standee Customizer Bar */}
      <div className="grid shrink-0 gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-4 sm:grid-cols-3 print:hidden">
        <div className="sm:col-span-2">
          <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-900">
            <Sparkles className="h-3.5 w-3.5 text-amber-600" />
            Standee Offer Headline
          </label>
          <input
            type="text"
            maxLength={60}
            value={standeeHook}
            onChange={(e) => setStandeeHook(e.target.value)}
            placeholder="Scan to Order • Unlock 10% OFF"
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-800 outline-none focus:border-emerald-700"
          />
        </div>
        <div>
          <label className="block text-xs font-bold uppercase tracking-wider text-emerald-900">
            Standee Color Theme
          </label>
          <select
            value={theme}
            onChange={(e) => setTheme(e.target.value as StandeeTheme)}
            className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-emerald-700"
          >
            <option value="emerald">Emerald Classic</option>
            <option value="amber">Warm Cafe Gold</option>
            <option value="midnight">Midnight Dark</option>
          </select>
        </div>
      </div>

      <form
        onSubmit={handleCreateTable}
        className="flex shrink-0 flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs print:hidden"
      >
        <input
          type="text"
          required
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="New table name (e.g. Table 4 or Patio 1)"
          className="min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
        />
        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          {creating ? "Generating..." : "Add & Generate QR"}
        </button>
        {error && <p className="w-full text-xs font-medium text-red-600">{error}</p>}
      </form>

      <div className="min-h-0 flex-1 overflow-y-auto pr-1 print:overflow-visible">
        <div className="grid gap-6 pb-4 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-2 print:gap-5">
        {tables.map((table) => {
          const dataUrl = qrMap[table.id];
          const hiddenInSinglePrint = singlePrintId !== null && singlePrintId !== table.id;
          return (
            <div
              key={table.id}
              className={`relative flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-center shadow-sm break-inside-avoid print:border-2 print:border-dashed print:border-slate-400 print:shadow-none ${
                hiddenInSinglePrint ? "print:hidden" : ""
              }`}
            >
              {/* Branded Header Strip */}
              <div
                className={`relative flex flex-col items-center px-5 py-4 ${themeStyle.headerBg} ${themeStyle.headerText}`}
              >
                <button
                  type="button"
                  onClick={() => void handleDeleteTable(table.id)}
                  title="Remove table"
                  className="absolute right-2.5 top-2.5 rounded-lg p-1.5 text-white/70 hover:bg-white/15 hover:text-white print:hidden"
                >
                  <Trash2 className="h-4 w-4" />
                </button>

                {logoDataUrl && (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={logoDataUrl}
                    alt={`${restaurantName} logo`}
                    className="mb-2 h-11 w-11 rounded-xl bg-white object-cover p-0.5 shadow-xs"
                  />
                )}
                <p className="text-xs font-extrabold uppercase tracking-[0.18em]">
                  {restaurantName}
                </p>
              </div>

              {/* Standee Body */}
              <div className="flex flex-1 flex-col items-center px-5 py-5">
                <span
                  className={`inline-flex items-center rounded-full border px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider ${themeStyle.badgeBg} ${themeStyle.badgeText}`}
                >
                  Table {table.label}
                </span>

                <p className={`mt-2.5 text-sm font-bold ${themeStyle.accentText}`}>
                  {standeeHook.trim() || "Scan to Order • Unlock 10% OFF"}
                </p>

                <div className="mt-4 flex h-48 w-48 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white p-2.5 shadow-xs">
                  {dataUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={dataUrl}
                      alt={`QR code for ${table.label}`}
                      className="h-42 w-42 object-contain"
                    />
                  ) : (
                    <QrCode className="h-10 w-10 animate-pulse text-slate-300" />
                  )}
                </div>

                <div className="mt-4 w-full border-t border-slate-100 pt-3 text-[11px] font-medium text-slate-500">
                  1. Scan QR &nbsp;•&nbsp; 2. Browse Menu &nbsp;•&nbsp; 3. Order &amp; Save
                </div>

                <p className="mt-2 text-[9px] font-semibold uppercase tracking-[0.2em] text-slate-400">
                  Powered by DineLoop
                </p>

                <div className="mt-3 flex flex-wrap items-center justify-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => printSingleStandee(table.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    <Printer className="h-3 w-3" />
                    Print Standee
                  </button>
                  <a
                    href={`/r/${restaurantSlug}?table=${table.qrToken}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-700 hover:text-emerald-800"
                  >
                    Preview Menu
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
            </div>
          );
        })}
        </div>
      </div>
    </div>
  );
}
