"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Settings,
  UserPlus,
  CheckCircle2,
  ExternalLink,
  Upload,
  Trash2,
  Printer,
  Volume2,
} from "lucide-react";
import { normalizeIndianPhoneE164 } from "@/lib/phone";
import { isValidEmail, isValidGstin, isValidUpiId } from "@/lib/validators/common";
import {
  DEFAULT_ORDER_SOUND_SETTINGS,
  type OrderSoundPreset,
  type OrderSoundSettings,
  loadOrderSoundSettings,
  saveOrderSoundSettings,
  playNewOrderSound,
  unlockOrderAudio,
} from "@/lib/sound";

interface StaffMemberRow {
  id: string;
  role: string;
  user: { id: string; name: string; email: string };
}

interface SettingsPanelProps {
  restaurant: {
    name: string;
    slug: string;
    phone: string | null;
    address: string | null;
    gstNumber: string | null;
    gstPercent: number;
    upiId: string | null;
    paymentQrDataUrl: string | null;
    timezone: string;
    whatsappPhoneId: string | null;
    googleReviewUrl: string | null;
    logoDataUrl: string | null;
    contactEmail: string | null;
    printerName: string | null;
    billPaperWidth: string;
    billFooterText: string | null;
  };
  members: StaffMemberRow[];
  canEditSettings: boolean;
  canManageStaff: boolean;
}

export function SettingsPanel({
  restaurant,
  members: initialMembers,
  canEditSettings,
  canManageStaff,
}: SettingsPanelProps) {
  const [name, setName] = useState(restaurant.name);
  const [phone, setPhone] = useState(restaurant.phone ?? "");
  const [address, setAddress] = useState(restaurant.address ?? "");
  const [gstNumber, setGstNumber] = useState(restaurant.gstNumber ?? "");
  const [gstPercent, setGstPercent] = useState(restaurant.gstPercent ?? 5);
  const [upiId, setUpiId] = useState(restaurant.upiId ?? "");
  const [paymentQrDataUrl, setPaymentQrDataUrl] = useState(restaurant.paymentQrDataUrl ?? "");
  const [timezone, setTimezone] = useState(restaurant.timezone);
  const [whatsappPhoneId, setWhatsappPhoneId] = useState(restaurant.whatsappPhoneId ?? "");
  const [googleReviewUrl, setGoogleReviewUrl] = useState(restaurant.googleReviewUrl ?? "");
  const [logoDataUrl, setLogoDataUrl] = useState(restaurant.logoDataUrl ?? "");
  const [contactEmail, setContactEmail] = useState(restaurant.contactEmail ?? "");
  const [printerName, setPrinterName] = useState(restaurant.printerName ?? "");
  const [billPaperWidth, setBillPaperWidth] = useState<"80mm" | "58mm">(
    restaurant.billPaperWidth === "58mm" ? "58mm" : "80mm",
  );
  const [billFooterText, setBillFooterText] = useState(
    restaurant.billFooterText ?? "Thanks For Your Visit!",
  );
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [settingsError, setSettingsError] = useState<string | null>(null);
  const [soundSettings, setSoundSettings] = useState<OrderSoundSettings>(
    DEFAULT_ORDER_SOUND_SETTINGS,
  );

  useEffect(() => {
    setSoundSettings(loadOrderSoundSettings());
  }, []);

  function updateSoundSettings(next: OrderSoundSettings) {
    setSoundSettings(next);
    saveOrderSoundSettings(next);
  }

  function handleCustomSoundUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setSettingsError("Audio file is too large. Please upload an MP3/WAV under 1.5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        updateSoundSettings({
          ...soundSettings,
          preset: "custom",
          customAudioDataUrl: reader.result,
          customAudioName: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
  }

  const [members, setMembers] = useState(initialMembers);
  const [staffName, setStaffName] = useState("");
  const [staffEmail, setStaffEmail] = useState("");
  const [staffPassword, setStaffPassword] = useState("");
  const [staffRole, setStaffRole] = useState<"STAFF" | "MANAGER">("STAFF");
  const [staffError, setStaffError] = useState<string | null>(null);

  function handleQrUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSettingsError(null);

    if (!["image/png", "image/jpeg", "image/jpg", "image/webp"].includes(file.type)) {
      setSettingsError("Please upload a PNG, JPG, or WebP image of your QR code.");
      return;
    }

    if (file.size > 400 * 1024) {
      setSettingsError("QR image must be under 400 KB. Take a cropped screenshot or compress it.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPaymentQrDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  function handleLogoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setSettingsError(null);

    if (!["image/png", "image/jpeg", "image/jpg", "image/webp"].includes(file.type)) {
      setSettingsError("Please upload a PNG, JPG, or WebP image for your restaurant logo.");
      return;
    }

    if (file.size > 400 * 1024) {
      setSettingsError("Logo image must be under 400 KB.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  }

  async function saveSettings(e: React.FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    setSettingsError(null);

    if (phone.trim() && !normalizeIndianPhoneE164(phone)) {
      setSettingsError("Enter a valid 10-digit Indian mobile number (starts with 6–9)");
      return;
    }
    if (!isValidGstin(gstNumber)) {
      setSettingsError("Enter a valid 15-character GSTIN (e.g. 22AAAAA0000A1Z5)");
      return;
    }
    if (!isValidUpiId(upiId)) {
      setSettingsError("Enter a valid UPI ID (e.g. brewhouse@ybl or merchant@okbizaxis)");
      return;
    }
    if (contactEmail.trim() && !isValidEmail(contactEmail)) {
      setSettingsError("Enter a valid contact email address");
      return;
    }

    const res = await fetch("/api/dashboard/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name,
        phone,
        address,
        gstNumber,
        gstPercent,
        upiId,
        paymentQrDataUrl: paymentQrDataUrl || undefined,
        timezone,
        whatsappPhoneId,
        googleReviewUrl: googleReviewUrl.trim() || undefined,
        logoDataUrl: logoDataUrl || undefined,
        contactEmail: contactEmail.trim() || undefined,
        printerName: printerName.trim() || undefined,
        billPaperWidth,
        billFooterText: billFooterText.trim() || undefined,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      setSavedMsg("Restaurant details saved.");
    } else {
      setSettingsError(data.error || "Could not save restaurant details");
    }
  }

  async function addStaff(e: React.FormEvent) {
    e.preventDefault();
    setStaffError(null);
    if (!isValidEmail(staffEmail)) {
      setStaffError("Enter a valid staff email address");
      return;
    }
    const res = await fetch("/api/dashboard/staff", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: staffName,
        email: staffEmail,
        password: staffPassword,
        role: staffRole,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setStaffError(data.error || "Could not add staff");
      return;
    }
    setMembers((prev) => {
      const exists = prev.some((m) => m.id === data.member.id);
      return exists
        ? prev.map((m) => (m.id === data.member.id ? data.member : m))
        : [...prev, data.member];
    });
    setStaffName("");
    setStaffEmail("");
    setStaffPassword("");
  }

  return (
    <div className="grid gap-8 lg:grid-cols-2">
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Settings className="h-5 w-5 text-emerald-800" />
            <h2 className="text-lg font-bold text-slate-900">Restaurant Profile</h2>
          </div>
          <Link
            href={`/r/${restaurant.slug}`}
            target="_blank"
            className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-900 hover:bg-emerald-100"
          >
            /r/{restaurant.slug}
            <ExternalLink className="h-3 w-3" />
          </Link>
        </div>

        <form onSubmit={saveSettings} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-600">Cafe / Restaurant Name</label>
            <input
              type="text"
              disabled={!canEditSettings}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600">Phone Number</label>
              <input
                type="tel"
                disabled={!canEditSettings}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                GSTIN (Printed on Bills)
              </label>
              <input
                type="text"
                disabled={!canEditSettings}
                value={gstNumber}
                onChange={(e) => setGstNumber(e.target.value.toUpperCase())}
                placeholder="22AAAAA0000A1Z5"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm uppercase outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                GST on Orders &amp; Bills
              </label>
              <select
                disabled={!canEditSettings}
                value={gstPercent}
                onChange={(e) => setGstPercent(Number(e.target.value))}
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emerald-700 disabled:bg-slate-100"
              >
                <option value={0}>0% — No GST (Disabled)</option>
                <option value={5}>5% — Standard Restaurant GST (2.5% + 2.5%)</option>
                <option value={12}>12% — GST (6% + 6%)</option>
                <option value={18}>18% — GST (9% + 9%)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">Outlet Address</label>
            <input
              type="text"
              disabled={!canEditSettings}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Shop 4, Indiranagar, Bengaluru"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              UPI ID (PhonePe / GPay / Paytm Dynamic QR)
            </label>
            <input
              type="text"
              disabled={!canEditSettings}
              value={upiId}
              onChange={(e) => setUpiId(e.target.value.toLowerCase())}
              placeholder="brewhouse@ybl"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Used to generate exact-amount UPI QR codes in POS. Money goes directly to your bank.
            </p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Upload Payment QR Image (Optional — PhonePe / GPay Standee)
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3">
              {paymentQrDataUrl ? (
                <div className="relative flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={paymentQrDataUrl}
                    alt="Uploaded Payment QR"
                    className="h-20 w-20 rounded-lg border border-slate-200 bg-white object-contain p-1"
                  />
                  {canEditSettings && (
                    <button
                      type="button"
                      onClick={() => setPaymentQrDataUrl("")}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No custom QR uploaded yet. Customers can still pay using your UPI ID above.
                </p>
              )}

              {canEditSettings && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {paymentQrDataUrl ? "Change QR Image" : "Upload QR Image"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleQrUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              PNG/JPG/WebP under 400 KB. Shown to guests on the QR menu and in POS.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-600">Timezone</label>
              <input
                type="text"
                disabled={!canEditSettings}
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600">
                WhatsApp Phone ID
              </label>
              <input
                type="text"
                disabled={!canEditSettings}
                value={whatsappPhoneId}
                onChange={(e) => setWhatsappPhoneId(e.target.value)}
                placeholder="Meta Cloud API ID"
                className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Restaurant Logo Photo (for QR Menu &amp; Branded Emails)
            </label>
            <div className="mt-1.5 flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
              {logoDataUrl ? (
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={logoDataUrl}
                    alt="Restaurant Logo"
                    className="h-14 w-14 rounded-xl border border-slate-200 bg-white object-cover"
                  />
                  {canEditSettings && (
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl("")}
                      className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  No logo uploaded yet. Upload your cafe/restaurant logo so guests see your brand on QR menus and emails.
                </p>
              )}

              {canEditSettings && (
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-3.5 w-3.5" />
                  {logoDataUrl ? "Change Logo" : "Upload Logo"}
                  <input
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleLogoUpload}
                    className="hidden"
                  />
                </label>
              )}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Restaurant Contact Email (Reply-To for Guest Emails)
            </label>
            <input
              type="email"
              disabled={!canEditSettings}
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="orders@yourcafe.in"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-600">
              Google Review Booster Link (Google Maps)
            </label>
            <input
              type="url"
              disabled={!canEditSettings}
              value={googleReviewUrl}
              onChange={(e) => setGoogleReviewUrl(e.target.value)}
              placeholder="https://g.page/r/your-cafe/review"
              className="mt-1 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Guests who rate 4★ or 5★ after an order are prompted to post on Google Maps. Lower ratings stay private.
            </p>
          </div>

          <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-900">
                <Printer className="h-4 w-4 text-emerald-800" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  Thermal Billing Printer &amp; Receipt Setup
                </span>
              </div>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Printer className="h-3.5 w-3.5" />
                Test Print Bill
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Printer Model / Name
                </label>
                <input
                  type="text"
                  disabled={!canEditSettings}
                  value={printerName}
                  onChange={(e) => setPrinterName(e.target.value)}
                  placeholder="e.g. TVSE RP3200 Lite"
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Thermal Paper Width
                </label>
                <select
                  disabled={!canEditSettings}
                  value={billPaperWidth}
                  onChange={(e) =>
                    setBillPaperWidth(e.target.value === "58mm" ? "58mm" : "80mm")
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
                >
                  <option value="80mm">80 mm (Standard 576 dots)</option>
                  <option value="58mm">58 mm (Compact)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600">
                Bill Footer Text
              </label>
              <input
                type="text"
                disabled={!canEditSettings}
                value={billFooterText}
                onChange={(e) => setBillFooterText(e.target.value)}
                placeholder="Thanks For Your Visit!"
                className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-700 disabled:bg-slate-100"
              />
            </div>

            <p className="text-[11px] leading-relaxed text-slate-500">
              To auto-print without popups on Windows: set your USB thermal printer as the default printer, launch Chrome with{" "}
              <code className="rounded bg-slate-200 px-1 py-0.5 text-[10px]">--kiosk-printing</code>, and turn{" "}
              <strong>Auto-Print Bills: ON</strong> in Orders (KDS).
            </p>
          </div>

          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-slate-900">
                <Volume2 className="h-4 w-4 text-emerald-800" />
                <span className="text-xs font-bold uppercase tracking-wider">
                  New Order Alert Sound (Speaker)
                </span>
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={soundSettings.enabled}
                  onChange={(e) =>
                    updateSoundSettings({ ...soundSettings, enabled: e.target.checked })
                  }
                  className="h-4 w-4 rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                />
                Play sound when new order placed
              </label>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Set Sound
                </label>
                <select
                  value={soundSettings.preset}
                  onChange={(e) =>
                    updateSoundSettings({
                      ...soundSettings,
                      preset: e.target.value as OrderSoundPreset,
                    })
                  }
                  className="mt-1 w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm font-medium outline-none focus:border-emerald-700"
                >
                  <option value="sound1">Sound-1 (Classic Kitchen Bell)</option>
                  <option value="sound2">Sound-2 (Double Ding-Dong)</option>
                  <option value="sound3">Sound-3 (Urgent Ringtone)</option>
                  <option value="custom">Custom Sound (Uploaded File)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Upload Your Custom Sound (MP3 / WAV)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                    <Upload className="h-3.5 w-3.5" />
                    Choose File
                    <input
                      type="file"
                      accept="audio/*"
                      onChange={handleCustomSoundUpload}
                      className="hidden"
                    />
                  </label>
                  {soundSettings.customAudioName ? (
                    <div className="flex min-w-0 flex-1 items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-xs text-slate-700 ring-1 ring-slate-200">
                      <span className="truncate">{soundSettings.customAudioName}</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateSoundSettings({
                            ...soundSettings,
                            preset: "sound1",
                            customAudioDataUrl: null,
                            customAudioName: null,
                          })
                        }
                        className="text-red-600 hover:text-red-700"
                        title="Remove custom sound"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <span className="text-xs text-slate-400">No file chosen</span>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="min-w-[200px] flex-1">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                  <span>Set Volume</span>
                  <span>{soundSettings.volume}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={soundSettings.volume}
                  onChange={(e) =>
                    updateSoundSettings({
                      ...soundSettings,
                      volume: Number(e.target.value),
                    })
                  }
                  className="mt-1.5 h-2 w-full cursor-pointer accent-emerald-700"
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  unlockOrderAudio();
                  playNewOrderSound(soundSettings);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-700 bg-white px-3.5 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50"
              >
                <Volume2 className="h-3.5 w-3.5" />
                Test Sound
              </button>
            </div>
          </div>

          {settingsError && (
            <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
              {settingsError}
            </p>
          )}

          {savedMsg && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
              <CheckCircle2 className="h-4 w-4" />
              {savedMsg}
            </p>
          )}

          {canEditSettings && (
            <button
              type="submit"
              className="rounded-xl bg-emerald-800 px-4 py-2 text-sm font-bold text-white hover:bg-emerald-900"
            >
              Save Profile
            </button>
          )}
        </form>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex items-center gap-2">
          <UserPlus className="h-5 w-5 text-emerald-800" />
          <h2 className="text-lg font-bold text-slate-900">Team &amp; Staff Logins</h2>
        </div>

        <ul className="mt-4 divide-y divide-slate-100 text-sm">
          {members.map((m) => (
            <li key={m.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-medium text-slate-900">{m.user.name}</p>
                <p className="text-xs text-slate-500">{m.user.email}</p>
              </div>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {m.role}
              </span>
            </li>
          ))}
        </ul>

        {canManageStaff && (
          <form onSubmit={addStaff} className="mt-5 space-y-3 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Add Staff / Manager
            </h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                required
                value={staffName}
                onChange={(e) => setStaffName(e.target.value)}
                placeholder="Full name"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-700"
              />
              <input
                type="email"
                required
                value={staffEmail}
                onChange={(e) => setStaffEmail(e.target.value)}
                placeholder="staff@brewhouse.in"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-700"
              />
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="password"
                required
                minLength={6}
                value={staffPassword}
                onChange={(e) => setStaffPassword(e.target.value)}
                placeholder="Password (min 6 chars)"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs outline-none focus:border-emerald-700"
              />
              <select
                value={staffRole}
                onChange={(e) => setStaffRole(e.target.value as "STAFF" | "MANAGER")}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs outline-none focus:border-emerald-700"
              >
                <option value="STAFF">STAFF (Kitchen / Counter)</option>
                <option value="MANAGER">MANAGER</option>
              </select>
            </div>
            {staffError && <p className="text-xs font-medium text-red-600">{staffError}</p>}
            <button
              type="submit"
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
            >
              Add Team Member
            </button>
          </form>
        )}
      </section>
    </div>
  );
}
