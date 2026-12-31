"use client";

import { X, RotateCcw, Printer } from "lucide-react";

export type PrinterFontFamily = "sans" | "Verdana" | "Arial" | "monospace";

export interface PrinterSettings {
  paperWidth: "80mm" | "58mm";
  mainWidthPx: number;
  scalePercent: number;
  outerTopPx: number;
  outerRightPx: number;
  outerBottomPx: number;
  outerLeftPx: number;
  fontFamily: PrinterFontFamily;
  restaurantNameFontSize: number;
  headerFooterFontSize: number;
  metaFontSize: number;
  itemFontSize: number;
  grandTotalFontSize: number;
  showCustomerInfo: boolean;
  showQrCode: boolean;
  headerText: string;
  footerText: string;
}

export const PRINTER_SETTINGS_STORAGE_KEY = "dineloop_printer_settings_v1";

export const DEFAULT_PRINTER_SETTINGS_80MM: PrinterSettings = {
  paperWidth: "80mm",
  mainWidthPx: 240,
  scalePercent: 100,
  outerTopPx: 4,
  outerRightPx: 6,
  outerBottomPx: 8,
  outerLeftPx: 4,
  fontFamily: "Verdana",
  restaurantNameFontSize: 13,
  headerFooterFontSize: 10,
  metaFontSize: 10,
  itemFontSize: 10,
  grandTotalFontSize: 13,
  showCustomerInfo: true,
  showQrCode: true,
  headerText: "",
  footerText: "",
};

export const DEFAULT_PRINTER_SETTINGS_58MM: PrinterSettings = {
  ...DEFAULT_PRINTER_SETTINGS_80MM,
  paperWidth: "58mm",
  mainWidthPx: 176,
  restaurantNameFontSize: 12,
  headerFooterFontSize: 9,
  metaFontSize: 9,
  itemFontSize: 9,
  grandTotalFontSize: 12,
};

export function getDefaultPrinterSettings(paperWidth?: string | null): PrinterSettings {
  return paperWidth === "58mm"
    ? { ...DEFAULT_PRINTER_SETTINGS_58MM }
    : { ...DEFAULT_PRINTER_SETTINGS_80MM };
}

export function loadPrinterSettings(paperWidth?: string | null): PrinterSettings {
  const fallback = getDefaultPrinterSettings(paperWidth);
  try {
    const raw = localStorage.getItem(PRINTER_SETTINGS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PrinterSettings>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

export function savePrinterSettings(settings: PrinterSettings): void {
  try {
    localStorage.setItem(PRINTER_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage errors
  }
}

export function resolveFontFamilyCss(family: PrinterFontFamily): string {
  switch (family) {
    case "Verdana":
      return "Verdana, Geneva, sans-serif";
    case "Arial":
      return "Arial, Helvetica, sans-serif";
    case "monospace":
      return "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";
    default:
      return "system-ui, -apple-system, BlinkMacSystemFont, sans-serif";
  }
}

interface PrinterSettingsModalProps {
  open: boolean;
  settings: PrinterSettings;
  onChange: (next: PrinterSettings) => void;
  onClose: () => void;
  onTestPrint: () => void;
}

export function PrinterSettingsModal({
  open,
  settings,
  onChange,
  onClose,
  onTestPrint,
}: PrinterSettingsModalProps) {
  if (!open) return null;

  function update<K extends keyof PrinterSettings>(key: K, value: PrinterSettings[K]) {
    const next = { ...settings, [key]: value };
    onChange(next);
    savePrinterSettings(next);
  }

  function handlePaperWidthChange(paperWidth: "80mm" | "58mm") {
    const nextWidth =
      paperWidth === "58mm"
        ? DEFAULT_PRINTER_SETTINGS_58MM.mainWidthPx
        : DEFAULT_PRINTER_SETTINGS_80MM.mainWidthPx;
    const next: PrinterSettings = {
      ...settings,
      paperWidth,
      mainWidthPx: nextWidth,
    };
    onChange(next);
    savePrinterSettings(next);
  }

  function handleReset() {
    const next = getDefaultPrinterSettings(settings.paperWidth);
    onChange(next);
    savePrinterSettings(next);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 print:hidden">
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-5 py-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Thermal Printer &amp; Bill Print Settings
            </h2>
            <p className="text-xs text-slate-500">
              Saved on this billing terminal. Adjust width/margins if edges clip on your thermal printer.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close printer settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5 p-5 text-sm">
          {/* Paper & Width */}
          <div className="grid gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Paper Size</span>
              <select
                value={settings.paperWidth}
                onChange={(e) =>
                  handlePaperWidthChange(e.target.value as "80mm" | "58mm")
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              >
                <option value="80mm">80 mm (576 dots)</option>
                <option value="58mm">58 mm (384 dots)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Billing Main Width (px)
              </span>
              <input
                type="number"
                min={140}
                max={340}
                value={settings.mainWidthPx}
                onChange={(e) =>
                  update(
                    "mainWidthPx",
                    Math.max(140, Math.min(340, Number(e.target.value) || 240)),
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              />
              <span className="mt-0.5 block text-[11px] text-slate-400">
                80mm safe: 230–250px • 58mm: 170–185px
              </span>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">Print Scale</span>
              <select
                value={settings.scalePercent}
                onChange={(e) => update("scalePercent", Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              >
                <option value={105}>105%</option>
                <option value={100}>100% (Default)</option>
                <option value={95}>95%</option>
                <option value={90}>90%</option>
                <option value={85}>85%</option>
                <option value={80}>80%</option>
              </select>
            </label>
          </div>

          {/* Outer Space */}
          <div>
            <span className="text-xs font-semibold text-slate-700">
              Billing Outer Space (px)
            </span>
            <div className="mt-1.5 grid grid-cols-4 gap-2">
              {(
                [
                  ["Top", "outerTopPx"],
                  ["Right", "outerRightPx"],
                  ["Bottom", "outerBottomPx"],
                  ["Left", "outerLeftPx"],
                ] as const
              ).map(([label, key]) => (
                <label key={key} className="block">
                  <span className="text-[11px] text-slate-500">{label}</span>
                  <input
                    type="number"
                    min={0}
                    max={40}
                    value={settings[key]}
                    onChange={(e) =>
                      update(key, Math.max(0, Math.min(40, Number(e.target.value) || 0)))
                    }
                    className="mt-0.5 w-full rounded-xl border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
                  />
                </label>
              ))}
            </div>
          </div>

          {/* Font Family & Sizes */}
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Billing Font Family
              </span>
              <select
                value={settings.fontFamily}
                onChange={(e) =>
                  update("fontFamily", e.target.value as PrinterFontFamily)
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              >
                <option value="Verdana">Verdana</option>
                <option value="Arial">Arial</option>
                <option value="sans">System Sans</option>
                <option value="monospace">Monospace (Thermal)</option>
              </select>
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Restaurant Name Size (px)
              </span>
              <input
                type="number"
                min={10}
                max={22}
                value={settings.restaurantNameFontSize}
                onChange={(e) =>
                  update(
                    "restaurantNameFontSize",
                    Math.max(10, Math.min(22, Number(e.target.value) || 13)),
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Header / Footer Size (px)
              </span>
              <input
                type="number"
                min={8}
                max={16}
                value={settings.headerFooterFontSize}
                onChange={(e) =>
                  update(
                    "headerFooterFontSize",
                    Math.max(8, Math.min(16, Number(e.target.value) || 10)),
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Date / Bill No. Size (px)
              </span>
              <input
                type="number"
                min={8}
                max={16}
                value={settings.metaFontSize}
                onChange={(e) =>
                  update(
                    "metaFontSize",
                    Math.max(8, Math.min(16, Number(e.target.value) || 10)),
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Item Listing Size (px)
              </span>
              <input
                type="number"
                min={8}
                max={16}
                value={settings.itemFontSize}
                onChange={(e) =>
                  update(
                    "itemFontSize",
                    Math.max(8, Math.min(16, Number(e.target.value) || 10)),
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Grand Total Size (px)
              </span>
              <input
                type="number"
                min={10}
                max={20}
                value={settings.grandTotalFontSize}
                onChange={(e) =>
                  update(
                    "grandTotalFontSize",
                    Math.max(10, Math.min(20, Number(e.target.value) || 13)),
                  )
                }
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-emerald-700"
              />
            </label>
          </div>

          {/* Text & Toggles */}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Custom Header Text (optional)
              </span>
              <input
                type="text"
                placeholder="Defaults to Restaurant Address & Phone"
                value={settings.headerText}
                onChange={(e) => update("headerText", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-700"
              />
            </label>

            <label className="block">
              <span className="text-xs font-semibold text-slate-700">
                Custom Footer Text (optional)
              </span>
              <input
                type="text"
                placeholder="Thanks For Your Visit."
                value={settings.footerText}
                onChange={(e) => update("footerText", e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-800 outline-none focus:border-emerald-700"
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-5 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={settings.showCustomerInfo}
                onChange={(e) => update("showCustomerInfo", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
              />
              Show Customer Name &amp; Phone
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={settings.showQrCode}
                onChange={(e) => update("showQrCode", e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
              />
              Print Bottom Menu / Offer QR Code
            </label>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Defaults
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTestPrint}
              className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
            >
              <Printer className="h-3.5 w-3.5" />
              Test Print Sample Bill
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl bg-emerald-800 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-900"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
