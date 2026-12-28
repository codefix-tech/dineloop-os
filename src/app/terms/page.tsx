import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Terms of Service — DineLoop OS",
};

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14 text-slate-800">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <h1 className="mt-6 text-3xl font-extrabold text-slate-900">Terms of Service</h1>
      <p className="mt-2 text-xs text-slate-500">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
        <section>
          <h2 className="text-base font-bold text-slate-900">1. Platform Usage</h2>
          <p className="mt-1.5">
            DineLoop OS provides cloud POS billing, Table QR ordering, Kitchen Display (KDS), and consent-based WhatsApp retention software for restaurants and cafes.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">2. Restaurant Responsibilities</h2>
          <p className="mt-1.5">
            Each participating restaurant is responsible for accurate menu pricing, GSTIN/tax details, fulfilling redeemed coupons, and complying with applicable WhatsApp Business messaging policies and Indian DPDP regulations.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">3. WhatsApp Messaging</h2>
          <p className="mt-1.5">
            Marketing messages may only be sent to guests who explicitly opt in via the Table QR menu or counter flow. Abuse or spam may result in suspension of messaging privileges.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">4. Availability</h2>
          <p className="mt-1.5">
            We strive for continuous uptime during restaurant operating hours. Scheduled maintenance and third-party API outages (such as Meta WhatsApp Cloud API) are handled with best-effort retries and logging.
          </p>
        </section>
      </div>
    </main>
  );
}
