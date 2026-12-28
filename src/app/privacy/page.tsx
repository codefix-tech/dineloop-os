import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = {
  title: "Privacy Policy — DineLoop OS",
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-14 text-slate-800">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800 hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Home
      </Link>

      <h1 className="mt-6 text-3xl font-extrabold text-slate-900">Privacy Policy</h1>
      <p className="mt-2 text-xs text-slate-500">Last updated: December 2026</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-slate-600">
        <section>
          <h2 className="text-base font-bold text-slate-900">1. Information We Collect</h2>
          <p className="mt-1.5">
            When guests voluntarily opt in via a restaurant&apos;s Table QR menu on DineLoop OS, we collect their name, WhatsApp phone number, optional date of birth, and visit history on behalf of that specific restaurant.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">2. How Information Is Used</h2>
          <p className="mt-1.5">
            Data is used strictly for restaurant operations (table orders, billing) and consent-based WhatsApp communications such as welcome coupons, birthday wishes, and win-back offers from the restaurant the guest visited.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">3. Opt-Out &amp; Data Deletion (DPDP Compliance)</h2>
          <p className="mt-1.5">
            Guests may opt out of WhatsApp messages at any time by replying <strong>STOP</strong> or <strong>UNSUBSCRIBE</strong>. Opt-out is processed immediately and automatically. Restaurants can manage or remove guest records inside their tenant-isolated CRM.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-slate-900">4. Tenant Isolation &amp; Security</h2>
          <p className="mt-1.5">
            Each restaurant&apos;s guest, menu, and order data is strictly isolated by tenant ID and protected with role-based access controls and encrypted HTTPS transport.
          </p>
        </section>
      </div>
    </main>
  );
}
