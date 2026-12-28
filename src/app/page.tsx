import Link from "next/link";
import {
  ArrowRight,
  UtensilsCrossed,
  Coffee,
  Store,
  Flame,
  Building2,
  Sparkles,
  CheckCircle2,
} from "lucide-react";
import { Hero3dPos } from "@/components/landing/hero-3d-pos";
import { CursorGlowBg } from "@/components/landing/cursor-glow-bg";
import { LandingNavbar } from "@/components/landing/navbar";
import { RotatingHeadline } from "@/components/landing/rotating-headline";
import { RepeatGuestGrowth } from "@/components/landing/repeat-guest-growth";
import { OrderJourney } from "@/components/landing/order-journey";
import { FiveProducts } from "@/components/landing/five-products";
import { ProductsSolutionsTabs } from "@/components/landing/products-solutions-tabs";
import { PricingSection } from "@/components/landing/pricing-section";
import { LandingFooter } from "@/components/landing/footer";

const MODULES = [
  "GST Billing",
  "KOT & KDS",
  "Table Floor Plan",
  "Smart QR Menu",
  "Shared Table Cart",
  "CRM & Loyalty",
  "WhatsApp Campaigns",
  "Hinglish Menu AI",
  "Sales Reports",
  "Staff & Roles",
];

const FORMATS = [
  { name: "Cafés & Bakeries", icon: Coffee, glow: "from-orange-500 to-amber-500 shadow-orange-500/25" },
  { name: "Fine Dine", icon: UtensilsCrossed, glow: "from-indigo-600 to-violet-600 shadow-indigo-600/25" },
  { name: "QSR & Takeaways", icon: Store, glow: "from-emerald-500 to-teal-500 shadow-emerald-500/25" },
  { name: "Cloud Kitchens", icon: Flame, glow: "from-rose-500 to-pink-500 shadow-rose-500/25" },
  { name: "Multi-Outlet Chains", icon: Building2, glow: "from-sky-500 to-blue-600 shadow-sky-500/25" },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "DineLoop OS",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  url: "https://dineloop.store",
  description:
    "Cloud restaurant POS, Table QR ordering, Kitchen Display (KDS), live rider GPS delivery tracking, AI Menu Assistant & automated WhatsApp retention for Indian restaurants and cafes.",
  offers: [
    {
      "@type": "Offer",
      name: "Customer Retention Plan",
      price: "499",
      priceCurrency: "INR",
    },
    {
      "@type": "Offer",
      name: "Full Restaurant OS Plan",
      price: "1499",
      priceCurrency: "INR",
    },
  ],
};

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-gradient-to-br from-indigo-50 via-white to-orange-50 pt-20 text-slate-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      {/* Interactive Cursor-Reactive Mesh & Dot-Grid Background */}
      <CursorGlowBg />

      {/* TMBill-Style Frosted Glass Mega-Menu Navbar */}
      <LandingNavbar />

      {/* Hero: Rotating Text on Left + Interactive 3D Glass POS on Right */}
      <section className="relative z-10 py-10 sm:py-14 lg:py-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 sm:gap-12 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-3.5 py-1.5 text-xs font-bold text-indigo-700 shadow-xs">
              <Sparkles className="h-3.5 w-3.5 text-orange-500" />
              Unified Tech Platform for Restaurant Growth
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Smart Cloud POS
              <span className="mt-2 flex flex-wrap items-center gap-2.5 text-slate-700 sm:gap-3">
                <span className="font-bold">Built for</span>
                <RotatingHeadline />
              </span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              Run counter GST billing, live kitchen KOT displays, shared table QR ordering, and automated WhatsApp birthday comebacks from one bright glassmorphic workspace.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/login"
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-indigo-600 to-violet-600 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-600/25 transition hover:-translate-y-0.5 hover:from-indigo-700 hover:to-violet-700"
              >
                Open Owner POS &amp; CRM
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/r/brew-house-cafe"
                className="inline-flex items-center gap-2 rounded-2xl border border-white/90 bg-white/88 px-6 py-3.5 text-sm font-bold text-slate-800 shadow-sm transition hover:-translate-y-0.5 hover:bg-white"
              >
                Preview Guest Table QR
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5 text-xs font-bold text-slate-600">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                5% GST Ready
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                UPI / Cash / Card
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                WhatsApp Cloud API
              </span>
            </div>
          </div>

          <div className="lg:col-span-6">
            <Hero3dPos />
          </div>
        </div>
      </section>

      {/* Repeat Guest Growth Showcase */}
      <RepeatGuestGrowth />

      {/* Every Module. One Platform. */}
      <section className="relative z-10 py-6">
        <div className="mx-auto max-w-6xl px-6">
          <div className="rounded-3xl border border-white/90 bg-white/80 p-6 shadow-[0_8px_32px_rgba(31,38,135,0.05),inset_0_1px_0_rgba(255,255,255,0.9)]">
            <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-500">
              Every Module. Every App. One Platform.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {MODULES.map((m) => (
                <span
                  key={m}
                  className="rounded-xl border border-white/90 bg-white/80 px-3.5 py-1.5 text-xs font-bold text-slate-700 shadow-2xs"
                >
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Auto-Playing 7-Step Order Journey (Middle of Landing Page) */}
      <OrderJourney />

      {/* Five Products. Every Screen Your Restaurant Runs On. */}
      <FiveProducts />

      {/* Interactive Products & Solutions Tabs + Changing Spotlight */}
      <ProductsSolutionsTabs />

      {/* Whatever You Serve, DineLoop Fits the Way You Run */}
      <section id="formats" className="relative z-10 py-10">
        <div className="mx-auto max-w-6xl px-6">
          <div className="rounded-3xl border border-white/90 bg-white/80 p-8 shadow-[0_8px_32px_rgba(31,38,135,0.05),inset_0_1px_0_rgba(255,255,255,0.9)]">
            <h2 className="text-center text-2xl font-extrabold text-slate-900">
              Whatever You Serve, DineLoop Fits the Way You Run.
            </h2>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {FORMATS.map((fmt) => {
                const Icon = fmt.icon;
                return (
                  <div
                    key={fmt.name}
                    className="inline-flex items-center gap-2.5 rounded-2xl border border-white/90 bg-white/92 px-4 py-2.5 text-sm font-bold text-slate-800 shadow-sm transition hover:-translate-y-0.5"
                  >
                    <span
                      className={`flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-md ${fmt.glow}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </span>
                    <span>{fmt.name}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Subscription Plans & Pricing */}
      <PricingSection />

      {/* Luminous Glass CTA Banner */}
      <section className="relative z-10 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="relative overflow-hidden rounded-3xl border border-white/40 bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 p-8 text-white shadow-2xl shadow-indigo-600/20 sm:p-12">
            <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-extrabold sm:text-3xl">
                  Ready to run your restaurant on DineLoop OS?
                </h2>
                <p className="mt-2 text-sm text-indigo-100">
                  Sign in with the demo owner account or scan a table QR to experience the full flow.
                </p>
              </div>
              <Link
                href="/login"
                className="shrink-0 rounded-2xl border border-white/80 bg-white/95 px-6 py-3.5 text-sm font-extrabold text-indigo-700 shadow-lg transition hover:-translate-y-0.5 hover:bg-white"
              >
                Launch Dashboard
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Glassmorphic Footer */}
      <LandingFooter />
    </div>
  );
}
