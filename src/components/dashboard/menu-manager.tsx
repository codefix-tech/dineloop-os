"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Trash2, Check, X, Sparkles, Upload, Loader2 } from "lucide-react";
import { formatPaiseToInr } from "@/lib/currency";

interface MenuItemRow {
  id: string;
  category: string;
  name: string;
  description: string | null;
  pricePaise: number;
  isVeg: boolean;
  isAvailable: boolean;
}

interface ImportedDraftRow {
  key: string;
  selected: boolean;
  category: string;
  name: string;
  description: string;
  priceRupees: string;
  isVeg: boolean;
}

export function MenuManager({ items: initialItems }: { items: MenuItemRow[] }) {
  const router = useRouter();
  const [items, setItems] = useState(initialItems);
  const [category, setCategory] = useState("Cold Brew & Coffee");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [priceRupees, setPriceRupees] = useState("");
  const [hasSizes, setHasSizes] = useState(false);
  const [sizePrices, setSizePrices] = useState<Array<{ label: string; price: string }>>([
    { label: "S", price: "" },
    { label: "M", price: "" },
    { label: "B", price: "" },
    { label: "L", price: "" },
  ]);
  const [isVeg, setIsVeg] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    category: "",
    name: "",
    description: "",
    priceRupees: "",
    isVeg: true,
  });

  const [importing, setImporting] = useState(false);
  const [importSaving, setImportSaving] = useState(false);
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [importedRows, setImportedRows] = useState<ImportedDraftRow[]>([]);

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setImportError(null);
    setImportSuccess(null);
    setImporting(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/dashboard/menu/import", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || "Could not extract menu from this file.");
        return;
      }
      const rows: ImportedDraftRow[] = (data.items ?? []).map(
        (
          item: {
            category: string;
            name: string;
            description: string;
            priceRupees: number;
            isVeg: boolean;
          },
          idx: number
        ) => ({
          key: `${Date.now()}-${idx}`,
          selected: true,
          category: item.category,
          name: item.name,
          description: item.description,
          priceRupees: String(item.priceRupees),
          isVeg: item.isVeg,
        })
      );
      setImportedRows(rows);
    } catch {
      setImportError("Network error while analyzing menu file.");
    } finally {
      setImporting(false);
    }
  }

  function updateImportedRow(key: string, patch: Partial<ImportedDraftRow>) {
    setImportedRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, ...patch } : row))
    );
  }

  async function handleSaveImported() {
    setImportError(null);
    setImportSuccess(null);
    const chosen = importedRows.filter((r) => r.selected);
    if (chosen.length === 0) {
      setImportError("Select at least one dish to add.");
      return;
    }

    const payloadItems = [];
    for (const row of chosen) {
      const price = Number(row.priceRupees);
      if (!row.name.trim() || !row.category.trim() || !Number.isFinite(price) || price <= 0) {
        setImportError(`Check category, name, and valid price for "${row.name || "Untitled"}".`);
        return;
      }
      payloadItems.push({
        category: row.category.trim(),
        name: row.name.trim(),
        description: row.description.trim() || undefined,
        priceRupees: price,
        isVeg: row.isVeg,
      });
    }

    setImportSaving(true);
    try {
      const res = await fetch("/api/dashboard/menu/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: payloadItems }),
      });
      const data = await res.json();
      if (!res.ok) {
        setImportError(data.error || "Could not save imported menu items.");
        return;
      }
      setItems((prev) => [...prev, ...(data.items ?? [])]);
      setImportedRows([]);
      setImportSuccess(`Added ${data.items?.length ?? payloadItems.length} dishes to your menu.`);
      router.refresh();
    } catch {
      setImportError("Network error while saving imported dishes.");
    } finally {
      setImportSaving(false);
    }
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (hasSizes) {
      const filledSizes = sizePrices
        .map((s) => ({ label: s.label.trim(), price: Number(s.price) }))
        .filter((s) => s.label.length > 0 && Number.isFinite(s.price) && s.price > 0);

      if (filledSizes.length === 0) {
        setError("Enter a valid ₹ price for at least one size (e.g. S, M, B, L).");
        return;
      }

      setSaving(true);
      try {
        const res = await fetch("/api/dashboard/menu/bulk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            items: filledSizes.map((s) => ({
              category,
              name: `${name.trim()} (${s.label})`,
              description: description.trim() || undefined,
              priceRupees: s.price,
              isVeg,
            })),
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          setError(data.error || "Could not add sized items");
          return;
        }
        setItems((prev) => [...prev, ...(data.items ?? [])]);
        setName("");
        setDescription("");
        setSizePrices((prev) => prev.map((s) => ({ ...s, price: "" })));
        router.refresh();
      } finally {
        setSaving(false);
      }
      return;
    }

    const numericPrice = Number(priceRupees);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("Enter a valid price in ₹.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/menu", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          name,
          description: description.trim() || undefined,
          priceRupees: numericPrice,
          isVeg,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not add menu item");
        return;
      }
      setItems((prev) => [...prev, data.item]);
      setName("");
      setDescription("");
      setPriceRupees("");
      router.refresh();
    } finally {
      setSaving(false);
    }
  }

  function startEdit(item: MenuItemRow) {
    setError(null);
    setEditingId(item.id);
    setEditDraft({
      category: item.category,
      name: item.name,
      description: item.description ?? "",
      priceRupees: String(item.pricePaise / 100),
      isVeg: item.isVeg,
    });
  }

  async function saveEdit(id: string) {
    setError(null);
    const numericPrice = Number(editDraft.priceRupees);
    if (!Number.isFinite(numericPrice) || numericPrice <= 0) {
      setError("Enter a valid price in ₹.");
      return;
    }

    const res = await fetch(`/api/dashboard/menu/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        category: editDraft.category,
        name: editDraft.name,
        description: editDraft.description.trim() || null,
        priceRupees: numericPrice,
        isVeg: editDraft.isVeg,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not update item");
      return;
    }
    setItems((prev) => prev.map((item) => (item.id === id ? data.item : item)));
    setEditingId(null);
    router.refresh();
  }

  async function toggleAvailability(id: string, nextValue: boolean) {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isAvailable: nextValue } : item)),
    );
    await fetch(`/api/dashboard/menu/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isAvailable: nextValue }),
    });
  }

  async function handleDelete(id: string) {
    setError(null);
    const res = await fetch(`/api/dashboard/menu/${id}`, { method: "DELETE" });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Could not delete item");
      return;
    }
    setItems((prev) => prev.filter((item) => item.id !== id));
    router.refresh();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-5">
      <div className="shrink-0 space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-800">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Import Menu from Photo or PDF (AI)
            </p>
            <p className="text-xs text-slate-600">
              Upload a menu photo (PNG, JPG, WebP) or PDF. AI extracts dishes, prices, categories &amp; writes descriptions if missing.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-emerald-800 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-900">
            {importing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Analyzing Menu...
              </>
            ) : (
              <>
                <Upload className="h-4 w-4" />
                Upload Menu Photo / PDF
              </>
            )}
            <input
              type="file"
              accept="image/png,image/jpeg,image/webp,application/pdf"
              disabled={importing || importSaving}
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
        </div>

        {importError && (
          <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {importError}
          </p>
        )}
        {importSuccess && (
          <p className="rounded-lg bg-emerald-100 px-3 py-2 text-xs font-semibold text-emerald-900">
            {importSuccess}
          </p>
        )}

        {importedRows.length > 0 && (
          <div className="space-y-3 rounded-xl border border-emerald-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-900">
                Review Extracted Dishes ({importedRows.filter((r) => r.selected).length}/{importedRows.length} selected)
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setImportedRows((prev) => prev.map((r) => ({ ...r, selected: true })))
                  }
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Select All
                </button>
                <button
                  type="button"
                  onClick={() => setImportedRows([])}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  Discard
                </button>
                <button
                  type="button"
                  disabled={importSaving}
                  onClick={handleSaveImported}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-800 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-900 disabled:opacity-60"
                >
                  <Check className="h-3.5 w-3.5" />
                  {importSaving
                    ? "Saving..."
                    : `Add Selected (${importedRows.filter((r) => r.selected).length})`}
                </button>
              </div>
            </div>

            <div className="max-h-96 space-y-2 overflow-y-auto pr-1">
              {importedRows.map((row) => (
                <div
                  key={row.key}
                  className={`grid gap-2 rounded-xl border p-2.5 sm:grid-cols-12 sm:items-center ${
                    row.selected
                      ? "border-emerald-200 bg-emerald-50/30"
                      : "border-slate-200 bg-slate-50 opacity-60"
                  }`}
                >
                  <div className="flex items-center gap-2 sm:col-span-3">
                    <input
                      type="checkbox"
                      checked={row.selected}
                      onChange={(e) =>
                        updateImportedRow(row.key, { selected: e.target.checked })
                      }
                      className="h-4 w-4 rounded border-slate-300 text-emerald-800"
                    />
                    <input
                      type="text"
                      value={row.category}
                      onChange={(e) =>
                        updateImportedRow(row.key, { category: e.target.value })
                      }
                      placeholder="Category"
                      className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-700"
                    />
                  </div>
                  <input
                    type="text"
                    value={row.name}
                    onChange={(e) => updateImportedRow(row.key, { name: e.target.value })}
                    placeholder="Dish name"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium outline-none focus:border-emerald-700 sm:col-span-3"
                  />
                  <input
                    type="text"
                    value={row.description}
                    onChange={(e) =>
                      updateImportedRow(row.key, { description: e.target.value })
                    }
                    placeholder="Description"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-700 sm:col-span-3"
                  />
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={row.priceRupees}
                    onChange={(e) =>
                      updateImportedRow(row.key, { priceRupees: e.target.value })
                    }
                    placeholder="₹"
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold outline-none focus:border-emerald-700 sm:col-span-2"
                  />
                  <button
                    type="button"
                    onClick={() => updateImportedRow(row.key, { isVeg: !row.isVeg })}
                    className={`rounded-lg border px-2 py-1.5 text-xs font-semibold sm:col-span-1 ${
                      row.isVeg
                        ? "border-emerald-300 bg-emerald-50 text-emerald-800"
                        : "border-rose-300 bg-rose-50 text-rose-700"
                    }`}
                  >
                    {row.isVeg ? "Veg" : "Non-Veg"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <form
        onSubmit={handleAdd}
        className="shrink-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Add New Dish / Drink
          </p>
          <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-emerald-800">
            <input
              type="checkbox"
              checked={hasSizes}
              onChange={(e) => setHasSizes(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-emerald-800"
            />
            Multiple Sizes (S / M / B / L / Half / Full)
          </label>
        </div>
        <div className="grid gap-3 sm:grid-cols-4">
          <input
            type="text"
            required
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder="Category (e.g. Shakes)"
            className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
          />
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Dish name (e.g. Mango Milk Shake)"
            className={`rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 ${
              hasSizes ? "sm:col-span-3" : "sm:col-span-2"
            }`}
          />
          {!hasSizes && (
            <input
              type="number"
              required
              min="1"
              step="0.01"
              value={priceRupees}
              onChange={(e) => setPriceRupees(e.target.value)}
              placeholder="Price (₹)"
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
            />
          )}
        </div>

        {hasSizes && (
          <div className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50/40 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-emerald-900">
                Enter ₹ price for each available size (leave blank to skip):
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSizePrices([
                      { label: "S", price: "" },
                      { label: "M", price: "" },
                      { label: "B", price: "" },
                      { label: "L", price: "" },
                    ])
                  }
                  className="rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  S / M / B / L
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSizePrices([
                      { label: "Half", price: "" },
                      { label: "Full", price: "" },
                    ])
                  }
                  className="rounded-md border border-emerald-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-50"
                >
                  Half / Full
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {sizePrices.map((sz, idx) => (
                <div key={idx} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1.5">
                  <input
                    type="text"
                    value={sz.label}
                    onChange={(e) =>
                      setSizePrices((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                      )
                    }
                    className="w-12 text-xs font-bold text-slate-700 outline-none"
                    placeholder="Size"
                  />
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={sz.price}
                    onChange={(e) =>
                      setSizePrices((prev) =>
                        prev.map((row, i) => (i === idx ? { ...row, price: e.target.value } : row)),
                      )
                    }
                    placeholder="₹"
                    className="min-w-0 flex-1 text-xs font-semibold outline-none"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description / ingredients (shown on QR menu & used by AI assistant)"
            className="min-w-[240px] flex-1 rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700"
          />
          <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <input
              type="checkbox"
              checked={isVeg}
              onChange={(e) => setIsVeg(e.target.checked)}
            />
            Veg
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            {saving ? "Adding..." : "Add Item"}
          </button>
        </div>
        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        )}
      </form>

      <div className="min-h-0 flex-1 overflow-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-sm">
          <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Category</th>
              <th className="px-4 py-3">Price</th>
              <th className="px-4 py-3">Availability</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {items.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                  No menu items yet. Add your first dish above!
                </td>
              </tr>
            ) : (
              items.map((item) => {
                const isEditing = editingId === item.id;
                if (isEditing) {
                  return (
                    <tr key={item.id} className="bg-emerald-50/40">
                      <td className="px-4 py-3 space-y-1.5">
                        <input
                          type="text"
                          value={editDraft.name}
                          onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        />
                        <input
                          type="text"
                          value={editDraft.description}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, description: e.target.value }))
                          }
                          placeholder="Description"
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="text"
                          value={editDraft.category}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, category: e.target.value }))
                          }
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={editDraft.priceRupees}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, priceRupees: e.target.value }))
                          }
                          className="w-24 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700">
                          <input
                            type="checkbox"
                            checked={editDraft.isVeg}
                            onChange={(e) =>
                              setEditDraft((d) => ({ ...d, isVeg: e.target.checked }))
                            }
                          />
                          Veg
                        </label>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void saveEdit(item.id)}
                            className="rounded-lg bg-emerald-600 p-1.5 text-white hover:bg-emerald-700"
                            title="Save"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingId(null)}
                            className="rounded-lg border border-slate-300 bg-white p-1.5 text-slate-600 hover:bg-slate-50"
                            title="Cancel"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                }

                return (
                  <tr key={item.id}>
                    <td className="px-4 py-3">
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
                        <span className="font-semibold text-slate-900">{item.name}</span>
                      </div>
                      {item.description && (
                        <p className="mt-0.5 text-xs text-slate-500">{item.description}</p>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{item.category}</td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      {formatPaiseToInr(item.pricePaise)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => void toggleAvailability(item.id, !item.isAvailable)}
                        className={`rounded-full px-3 py-1 text-xs font-semibold ${
                          item.isAvailable
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.isAvailable ? "In Stock" : "Sold Out"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(item)}
                          title="Edit item"
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-emerald-50 hover:text-emerald-800"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(item.id)}
                          title="Delete item"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
