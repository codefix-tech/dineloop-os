"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import QRCode from "qrcode";
import { Printer, QrCode, Plus, Trash2 } from "lucide-react";

export interface TableQrItem {
  id: string;
  label: string;
  qrToken: string;
}

interface TableQrGridProps {
  restaurantName: string;
  restaurantSlug: string;
  baseUrl: string;
  tables: TableQrItem[];
}

export function TableQrGrid({
  restaurantName,
  restaurantSlug,
  baseUrl,
  tables: initialTables,
}: TableQrGridProps) {
  const router = useRouter();
  const [tables, setTables] = useState<TableQrItem[]>(initialTables);
  const [qrMap, setQrMap] = useState<Record<string, string>>({});
  const [newLabel, setNewLabel] = useState("");
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setTables(initialTables);
  }, [initialTables]);

  useEffect(() => {
    let cancelled = false;
    async function generateAll() {
      const entries = await Promise.all(
        tables.map(async (t) => {
          const targetUrl = `${baseUrl.replace(/\/$/, "")}/r/${restaurantSlug}?table=${encodeURIComponent(t.qrToken)}`;
          const dataUrl = await QRCode.toDataURL(targetUrl, {
            width: 320,
            margin: 2,
            color: { dark: "#1c1917", light: "#ffffff" },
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
  }, [baseUrl, restaurantSlug, tables]);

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

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tables &amp; QR Codes</h1>
          <p className="text-sm text-slate-600">
            Generate table QR codes and print table tents for <strong>{restaurantName}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
        >
          <Printer className="h-4 w-4" />
          Print Table Tents
        </button>
      </div>

      <form
        onSubmit={handleCreateTable}
        className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs print:hidden"
      >
        <input
          type="text"
          required
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          placeholder="New table name (e.g. Table 4 or Patio 1)"
          className="min-w-[220px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-amber-500"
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

      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {tables.map((table) => {
          const dataUrl = qrMap[table.id];
          return (
            <div
              key={table.id}
              className="relative flex flex-col items-center rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm break-inside-avoid"
            >
              <button
                type="button"
                onClick={() => void handleDeleteTable(table.id)}
                title="Remove table"
                className="absolute right-3 top-3 rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600 print:hidden"
              >
                <Trash2 className="h-4 w-4" />
              </button>

              <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
                {restaurantName}
              </p>
              <h2 className="mt-1 text-lg font-bold text-slate-900">{table.label}</h2>
              <p className="mt-1 text-xs text-slate-500">
                Scan to Order &amp; Unlock 10% OFF
              </p>

              <div className="mt-4 flex h-48 w-48 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 p-2">
                {dataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={dataUrl} alt={`QR code for ${table.label}`} className="h-44 w-44" />
                ) : (
                  <QrCode className="h-10 w-10 animate-pulse text-slate-300" />
                )}
              </div>

              <a
                href={`/r/${restaurantSlug}?table=${table.qrToken}`}
                target="_blank"
                rel="noreferrer"
                className="mt-3 inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-emerald-700 hover:text-emerald-800 print:hidden"
              >
                Preview Menu
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
}
