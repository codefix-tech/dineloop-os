import Link from "next/link";
import { ShieldCheck, MessageSquareHeart, QrCode, ArrowUpRight, Mail } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";

const PRODUCT_LINKS = [
  { label: "POS Billing & Floor Plan", href: "/dashboard/pos" },
  { label: "Kitchen Display (KDS)", href: "/dashboard/orders" },
  { label: "Tables & QR Tents", href: "/dashboard/tables" },
  { label: "Menu Catalog", href: "/dashboard/menu" },
  { label: "WhatsApp Campaigns", href: "/dashboard/campaigns" },
  { label: "Sales & GST Reports", href: "/dashboard/reports" },
];

const SOLUTION_LINKS = [
  { label: "Cafés & Bakeries", href: "/r/brew-house-cafe" },
  { label: "Fine Dine Restaurants", href: "/dashboard/pos" },
  { label: "QSR & Takeaways", href: "/dashboard/pos" },
  { label: "Cloud Kitchens", href: "/dashboard/orders" },
  { label: "Multi-Outlet & Teams", href: "/dashboard/settings" },
];

const COMPANY_LINKS = [
  { label: "One Order, Start to Finish", href: "#journey" },
  { label: "Five Product Screens", href: "#five-products" },
  { label: "Register Your Outlet", href: "/register" },
  { label: "Owner & Staff Login", href: "/login" },
  { label: "Privacy Policy", href: "/privacy" },
  { label: "Terms of Service", href: "/terms" },
];

export function LandingFooter() {
  return (
    <footer className="relative z-10 border-t border-white/90 bg-white/88">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Brand Column */}
          <div className="lg:col-span-4">
            <BrandLogo href="/" size="md" />

            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-600">
              All-in-one restaurant operating system built for India — uniting counter GST billing, table QR ordering, kitchen KDS, and automated WhatsApp retention.
            </p>

            <a
              href="mailto:dineloop.store@gmail.com"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-800 hover:underline"
            >
              <Mail className="h-3.5 w-3.5" />
              dineloop.store@gmail.com
            </a>

            <div className="mt-5 flex flex-wrap gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-[11px] font-bold text-emerald-700">
                <ShieldCheck className="h-3.5 w-3.5" />
                5% GST Ready
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/90 px-3 py-1 text-[11px] font-bold text-emerald-900">
                <MessageSquareHeart className="h-3.5 w-3.5" />
                WhatsApp Cloud API
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-[11px] font-bold text-amber-800">
                <QrCode className="h-3.5 w-3.5" />
                Shared Table QR
              </span>
            </div>

            <div className="mt-5">
              <a
                href="https://www.producthunt.com/posts/dineloop-os?utm_source=badge-featured&utm_medium=badge&utm_source=badge-dineloop-os"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block transition hover:opacity-90"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1391928&theme=neutral"
                  alt="DineLoop OS - QR menu, AI import & WhatsApp retention OS for restaurants | Product Hunt"
                  width={220}
                  height={48}
                  className="h-11 w-auto"
                />
              </a>
            </div>
          </div>

          {/* Link Columns */}
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Products
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {PRODUCT_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-slate-600 transition hover:text-emerald-800"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Solutions
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {SOLUTION_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-slate-600 transition hover:text-emerald-800"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="col-span-2 sm:col-span-1">
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                Platform &amp; Legal
              </p>
              <ul className="mt-4 space-y-2.5 text-sm">
                {COMPANY_LINKS.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-slate-600 transition hover:text-emerald-800"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom Legal & Status Strip */}
        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-slate-200/70 pt-6 text-xs text-slate-500 sm:flex-row sm:items-center">
          <p>© {new Date().getFullYear()} DineLoop OS. Built for restaurants &amp; cafes across India.</p>

          <div className="flex flex-wrap items-center gap-5">
            <Link
              href="/api/health"
              target="_blank"
              className="inline-flex items-center gap-1.5 font-semibold text-emerald-700 hover:underline"
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
              All Systems Operational
              <ArrowUpRight className="h-3 w-3" />
            </Link>
            <Link href="/privacy" className="font-medium hover:text-emerald-800">
              Privacy
            </Link>
            <Link href="/terms" className="font-medium hover:text-emerald-800">
              Terms
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
