"use client";

import { useState } from "react";
import { MessageSquareHeart, CheckCircle2, Sparkles, Save, Send, AlertTriangle } from "lucide-react";
import {
  CAMPAIGN_META,
  EDITABLE_CAMPAIGN_TYPES,
  findMissingPlaceholders,
  renderCampaignPreview,
  type CampaignConfigDTO,
  type EditableCampaignType,
} from "@/lib/campaign-templates";

const PLACEHOLDERS = ["{{name}}", "{{restaurant}}", "{{code}}", "{{offer}}", "{{days}}"];

interface CampaignTemplatesEditorProps {
  restaurantName: string;
  initialConfigs: Record<EditableCampaignType, CampaignConfigDTO>;
  canEdit: boolean;
}

export function CampaignTemplatesEditor({
  restaurantName,
  initialConfigs,
  canEdit,
}: CampaignTemplatesEditorProps) {
  const [activeType, setActiveType] = useState<EditableCampaignType>("WELCOME");
  const [configs, setConfigs] = useState(initialConfigs);
  const [sampleGuest, setSampleGuest] = useState("Aarav");
  const [testPhone, setTestPhone] = useState("");
  const [testMode, setTestMode] = useState<"template" | "text">("template");
  const [testing, setTesting] = useState(false);
  const [testFeedback, setTestFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const current = configs[activeType];
  const meta = CAMPAIGN_META[activeType];
  const missingPlaceholders = findMissingPlaceholders(current.messageTemplate);

  async function handleTestSend() {
    setTestFeedback(null);
    if (!testPhone.trim()) {
      setTestFeedback({ type: "err", text: "Enter a 10-digit WhatsApp number to test." });
      return;
    }
    setTesting(true);
    try {
      const res = await fetch("/api/dashboard/campaigns/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: activeType,
          phone: testPhone.trim(),
          guestName: sampleGuest.trim() || "Guest",
          mode: testMode,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTestFeedback({ type: "err", text: data.error || "Test send failed" });
        return;
      }
      setTestFeedback({
        type: "ok",
        text: `Sent (${data.providerMessageId})`,
      });
    } catch {
      setTestFeedback({ type: "err", text: "Network error while sending test." });
    } finally {
      setTesting(false);
    }
  }

  function updateCurrent(patch: Partial<CampaignConfigDTO>) {
    setFeedback(null);
    setConfigs((prev) => ({
      ...prev,
      [activeType]: { ...prev[activeType], ...patch },
    }));
  }

  function insertPlaceholder(token: string) {
    if (!canEdit) return;
    updateCurrent({
      messageTemplate: `${current.messageTemplate}${current.messageTemplate.endsWith(" ") ? "" : " "}${token}`,
    });
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await fetch("/api/dashboard/campaigns/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(current),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: "err", text: data.error || "Could not save template" });
        return;
      }
      setFeedback({ type: "ok", text: `Saved ${meta.title} template!` });
    } catch {
      setFeedback({ type: "err", text: "Network error while saving." });
    } finally {
      setSaving(false);
    }
  }

  const previewText = renderCampaignPreview(current.messageTemplate, {
    name: sampleGuest.trim() || "Guest",
    restaurant: restaurantName,
    code: meta.sampleCode,
    offer: current.offerLabel,
    days: current.validDays,
  });

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-xs">
            <MessageSquareHeart className="h-4 w-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Campaign Templates &amp; Offers
            </h2>
            <p className="text-xs text-slate-500">
              Customize discount text, validity, and personalized WhatsApp messages per event.
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          {EDITABLE_CAMPAIGN_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              onClick={() => {
                setActiveType(type);
                setFeedback(null);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                activeType === type
                  ? "bg-white text-emerald-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              {CAMPAIGN_META[type].title}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-5 grid gap-6 lg:grid-cols-12">
        <form onSubmit={handleSave} className="space-y-4 lg:col-span-7">
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3">
            <div>
              <p className="text-sm font-bold text-slate-900">{meta.title}</p>
              <p className="text-xs text-slate-500">{meta.trigger}</p>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-bold text-slate-700">
              <input
                type="checkbox"
                disabled={!canEdit}
                checked={current.enabled}
                onChange={(e) => updateCurrent({ enabled: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
              />
              {current.enabled ? "Active" : "Paused"}
            </label>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700">
                Offer / Discount Label
              </label>
              <input
                type="text"
                required
                disabled={!canEdit}
                value={current.offerLabel}
                onChange={(e) => updateCurrent({ offerLabel: e.target.value })}
                placeholder="e.g. Free Dessert or 20% OFF"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Valid For (Days)
              </label>
              <input
                type="number"
                required
                min={1}
                max={365}
                disabled={!canEdit}
                value={current.validDays}
                onChange={(e) =>
                  updateCurrent({ validDays: Math.max(1, Number(e.target.value) || 1) })
                }
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="block text-xs font-semibold text-slate-700">
                Personalized Message Template
              </label>
              <div className="flex flex-wrap gap-1">
                {PLACEHOLDERS.map((token) => (
                  <button
                    key={token}
                    type="button"
                    disabled={!canEdit}
                    onClick={() => insertPlaceholder(token)}
                    className="rounded-md border border-emerald-200 bg-emerald-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-emerald-900 hover:bg-emerald-100 disabled:opacity-50"
                  >
                    {token}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              required
              disabled={!canEdit}
              value={current.messageTemplate}
              onChange={(e) => updateCurrent({ messageTemplate: e.target.value })}
              className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
            />
            {missingPlaceholders.length > 0 && (
              <p className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                Tip: Include {missingPlaceholders.join(" and ")} so guests see their name and coupon code.
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {canEdit && (
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-900 disabled:opacity-60"
              >
                <Save className="h-3.5 w-3.5" />
                {saving ? "Saving..." : `Save ${meta.title}`}
              </button>
            )}
            {feedback && (
              <span
                className={`inline-flex items-center gap-1 text-xs font-semibold ${
                  feedback.type === "ok" ? "text-emerald-700" : "text-red-600"
                }`}
              >
                {feedback.type === "ok" && <CheckCircle2 className="h-4 w-4" />}
                {feedback.text}
              </span>
            )}
          </div>
        </form>

        {/* Live WhatsApp Bubble Preview */}
        <div className="flex flex-col justify-between rounded-2xl border border-emerald-100 bg-gradient-to-br from-emerald-50/80 via-white to-teal-50/60 p-5 lg:col-span-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800">
                <Sparkles className="h-3.5 w-3.5" />
                Live WhatsApp Preview
              </span>
              <input
                type="text"
                value={sampleGuest}
                onChange={(e) => setSampleGuest(e.target.value)}
                placeholder="Guest name"
                className="w-28 rounded-lg border border-emerald-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-800 outline-none focus:border-emerald-400"
              />
            </div>

            <div className="mt-4 rounded-2xl rounded-tl-sm border border-emerald-100 bg-white p-4 text-sm leading-relaxed text-slate-800 shadow-sm">
              {previewText}
              <p className="mt-2 text-right text-[10px] font-medium text-slate-400">
                9:00 AM • ✓✓
              </p>
            </div>
          </div>

          <p className="mt-4 text-[11px] text-slate-500">
            Note: Real WhatsApp delivery via Meta Cloud API requires approved templates matching your variable order (<code>{`{{1}} name, {{2}} restaurant, {{3}} code, {{4}} offer`}</code>).
          </p>

          {canEdit && (
            <div className="mt-4 border-t border-emerald-100 pt-4">
              <p className="text-[11px] font-bold text-emerald-900">Send Live Test</p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  type="tel"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="9876543210"
                  className="min-w-0 flex-1 rounded-lg border border-emerald-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-emerald-500"
                />
                <select
                  value={testMode}
                  onChange={(e) => setTestMode(e.target.value as "template" | "text")}
                  className="rounded-lg border border-emerald-200 bg-white px-2 py-1.5 text-[11px] font-semibold text-slate-700 outline-none focus:border-emerald-500"
                >
                  <option value="template">Template</option>
                  <option value="text">Text (24h)</option>
                </select>
                <button
                  type="button"
                  disabled={testing}
                  onClick={handleTestSend}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-60"
                >
                  <Send className="h-3 w-3" />
                  {testing ? "Sending..." : "Test"}
                </button>
              </div>
              {testFeedback && (
                <p
                  className={`mt-2 break-all font-mono text-[10px] font-semibold ${
                    testFeedback.type === "ok" ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {testFeedback.text}
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
