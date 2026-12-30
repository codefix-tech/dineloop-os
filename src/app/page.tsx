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
import { SeoStructuredDataAndFaq } from "@/components/landing/faq-section";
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
  { name: "Cafés & Bakeries", icon: Coffee, glow: "from-amber-600 to-amber-500 shadow-amber-600/15" },
  { name: "Fine Dine", icon: UtensilsCrossed, glow: "from-emerald-900 to-emerald-800 shadow-emerald-800/25" },
  { name: "QSR & Takeaways", icon: Store, glow: "from-emerald-500 to-teal-500 shadow-emerald-500/25" },
  { name: "Cloud Kitchens", icon: Flame, glow: "from-slate-800 to-slate-700 shadow-slate-900/10" },
  { name: "Multi-Outlet Chains", icon: Building2, glow: "from-emerald-800 to-emerald-700 shadow-emerald-900/15" },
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
  ],
};

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-x-clip bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 pt-20 text-slate-900">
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
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-bold text-emerald-900">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" />
              Restaurant POS, QR Ordering &amp; Guest Retention
            </span>

            <h1 className="mt-5 text-3xl font-extrabold tracking-[-0.035em] text-slate-900 sm:text-5xl lg:text-[3.5rem] lg:leading-[1.08]">
              Smart Cloud POS
              <span className="mt-2 flex flex-nowrap items-center gap-2 text-slate-700 sm:gap-3">
                <span className="shrink-0 whitespace-nowrap text-2xl font-bold sm:text-4xl lg:text-[2.65rem]">
                  Built for
                </span>
                <RotatingHeadline />
              </span>
            </h1>

            <p className="mt-5 text-base leading-relaxed text-slate-600 sm:text-lg">
              Serve faster and turn first-time diners into repeat regulars. Run 5% GST billing, live kitchen KOT displays, table QR ordering, rider GPS tracking, and automated WhatsApp offers from one unified system.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/register"
                className="inline-flex items-center gap-2 rounded-2xl bg-emerald-900 px-6 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:bg-emerald-800"
              >
                Start Your Restaurant
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/r/brew-house-cafe"
                className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 shadow-xs transition hover:-translate-y-0.5 hover:border-slate-300"
              >
                Preview Guest Table QR
              </Link>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-5 text-xs font-bold text-slate-600">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                5% CGST/SGST Ready
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Zero Hardware Cost
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                Direct Bank UPI
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" />
                WhatsApp Automation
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
          <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xs">
            <p className="text-center text-xs font-bold uppercase tracking-widest text-slate-500">
              Every Module. Every App. One Platform.
            </p>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              {MODULES.map((m) => (
                <span
                  key={m}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700"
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
          <div className="rounded-3xl border border-slate-200 bg-white p-8 shadow-xs">
            <h2 className="text-center text-2xl font-extrabold text-slate-900">
              Whatever You Serve, DineLoop Fits the Way You Run.
            </h2>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {FORMATS.map((fmt) => {
                const Icon = fmt.icon;
                return (
                  <div
                    key={fmt.name}
                    className="inline-flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-2.5 text-sm font-bold text-slate-800 transition hover:-translate-y-0.5 hover:bg-white"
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

      {/* FAQ & Structured Data for Google Search */}
      <SeoStructuredDataAndFaq />

      {/* Branded CTA Banner */}
      <section className="relative z-10 py-16">
        <div className="mx-auto max-w-6xl px-6">
          <div className="relative overflow-hidden rounded-3xl bg-emerald-900 p-8 text-white shadow-xl shadow-emerald-900/15 sm:p-12">
            <div className="relative flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-2xl font-extrabold sm:text-3xl">
                  Ready to grow repeat guests on DineLoop OS?
                </h2>
                <p className="mt-2 text-sm text-emerald-100">
                  Set up your restaurant in 30 seconds — print your table QRs, launch WhatsApp offers, and go live today.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-3">
                <Link
                  href="/register"
                  className="rounded-2xl bg-amber-500 px-6 py-3.5 text-sm font-extrabold text-slate-950 shadow-md transition hover:-translate-y-0.5 hover:bg-amber-400"
                >
                  Register Your Outlet
                </Link>
                <Link
                  href="/login"
                  className="rounded-2xl border border-white/25 bg-white/10 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  Owner Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Professional Glassmorphic Footer */}
      <LandingFooter />
    </div>
  );
}
