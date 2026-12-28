"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  UtensilsCrossed,
  ChevronDown,
  ArrowRight,
  MonitorSmartphone,
  ChefHat,
  QrCode,
  MessageSquareHeart,
  BarChart3,
  Bot,
  Users,
  TicketCheck,
  Settings,
  Coffee,
  Store,
  Flame,
  Building2,
  Menu,
  X,
  Sparkles,
  BookOpen,
  PlayCircle,
  ShieldCheck,
  Layers,
  Plug,
  Smartphone,
  CreditCard,
} from "lucide-react";

type MenuKey = "products" | "solutions" | "integrations" | "resources" | "company" | null;

const PRODUCT_CATEGORIES = [
  {
    id: "foh",
    num: "01",
    label: "Front of House",
    tagline: "Faster billing, happier guests",
    items: [
      {
        title: "POS Billing",
        desc: "Master & terminal billing for Dine-In, Takeaway & Delivery",
        href: "/dashboard/pos",
        icon: MonitorSmartphone,
      },
      {
        title: "Table Management",
        desc: "Visual floor plan showing Vacant vs. Occupied tables live",
        href: "/dashboard/pos",
        icon: Layers,
      },
      {
        title: "Tables & QR Tents",
        desc: "Generate unique printable QR table tents in seconds",
        href: "/dashboard/tables",
        icon: QrCode,
      },
    ],
  },
  {
    id: "kitchen",
    num: "02",
    label: "Kitchen Suite",
    tagline: "Every order to the right station",
    items: [
      {
        title: "Kitchen Display (KDS)",
        desc: "Live KOT tickets with elapsed prep timers & delay alerts",
        href: "/dashboard/orders",
        icon: ChefHat,
      },
      {
        title: "Menu Catalog",
        desc: "Live dish availability toggles, categories & INR pricing",
        href: "/dashboard/menu",
        icon: UtensilsCrossed,
      },
    ],
  },
  {
    id: "digital",
    num: "03",
    label: "Digital Ordering",
    tagline: "Take orders on every channel",
    items: [
      {
        title: "Table & QR Ordering",
        desc: "Multi-guest shared table cart synced straight to KDS",
        href: "/r/brew-house-cafe",
        icon: QrCode,
      },
      {
        title: "Hinglish AI Menu Assistant",
        desc: "Grounded Gemini Q&A helper for veg, spice & coffee queries",
        href: "/r/brew-house-cafe",
        icon: Bot,
      },
    ],
  },
  {
    id: "crm",
    num: "04",
    label: "Marketing & CRM",
    tagline: "Turn first visits into regulars",
    items: [
      {
        title: "Guests CRM Directory",
        desc: "Verified +91 phone numbers, birthdays & visit history",
        href: "/dashboard/customers",
        icon: Users,
      },
      {
        title: "WhatsApp Campaigns",
        desc: "Automated birthday wishes & 30-day win-back nudges",
        href: "/dashboard/campaigns",
        icon: MessageSquareHeart,
      },
      {
        title: "Coupon Redeemer",
        desc: "Atomic single-use counter redemption to track true ROI",
        href: "/dashboard/redeem",
        icon: TicketCheck,
      },
    ],
  },
  {
    id: "analytics",
    num: "05",
    label: "Analytics & Team",
    tagline: "Know your numbers, anywhere",
    items: [
      {
        title: "Sales & GST Reports",
        desc: "Gross revenue, 5% GST, UPI/Cash/Card splits & top dishes",
        href: "/dashboard/reports",
        icon: BarChart3,
      },
      {
        title: "Settings & Staff Roles",
        desc: "Owner, Manager & Staff logins with tenant isolation",
        href: "/dashboard/settings",
        icon: Settings,
      },
    ],
  },
];

const SOLUTION_FORMATS = [
  { label: "Cafés & Bakeries", desc: "Counter billing & birthday rewards", icon: Coffee, href: "/r/brew-house-cafe" },
  { label: "Dine-in & Fine Dine", desc: "Floor plans & shared table carts", icon: UtensilsCrossed, href: "/dashboard/pos" },
  { label: "QSR & Takeaways", desc: "Fast GST bills & UPI settlement", icon: Store, href: "/dashboard/pos" },
  { label: "Cloud Kitchens", desc: "Live KDS board & stock toggles", icon: Flame, href: "/dashboard/orders" },
  { label: "Multi-outlet Chains", desc: "Centralized roles & settings", icon: Building2, href: "/dashboard/settings" },
];

const SOLUTION_ROLES = [
  { label: "Owners", desc: "Revenue, GST & repeat guest ROI", href: "/dashboard/reports" },
  { label: "Outlet Managers", desc: "Tables, menu & WhatsApp campaigns", href: "/dashboard" },
  { label: "Captains & Floor Staff", desc: "POS billing & coupon verification", href: "/dashboard/pos" },
  { label: "Kitchen Teams", desc: "Live KOT tickets & prep timers", href: "/dashboard/orders" },
];

const INTEGRATIONS = [
  {
    title: "WhatsApp Cloud API",
    desc: "Automated templates, delivery webhooks & STOP opt-outs",
    href: "/dashboard/campaigns",
    icon: Smartphone,
  },
  {
    title: "UPI, Cash & Card Tender",
    desc: "Multi-mode settlement with automatic 5% GST invoices",
    href: "/dashboard/pos",
    icon: CreditCard,
  },
  {
    title: "Gemini AI Assistant",
    desc: "English & Hinglish menu recommendations grounded in live items",
    href: "/r/brew-house-cafe",
    icon: Bot,
  },
  {
    title: "Webhook & Cron Sweeps",
    desc: "Idempotent daily birthday & 30-day win-back schedulers",
    href: "/dashboard/settings",
    icon: Plug,
  },
];

const RESOURCES = [
  { title: "One Order, Start to Finish", desc: "Auto-playing 7-step flow from QR to report", href: "#journey", icon: PlayCircle },
  { title: "Try the Guest QR Menu", desc: "Scan-style live demo for Brew House Cafe", href: "/r/brew-house-cafe", icon: QrCode },
  { title: "Five Product Screens", desc: "Switch through every live DineLoop screen", href: "#five-products", icon: BookOpen },
  { title: "API & Health Check", desc: "Database readiness probe endpoint", href: "/api/health", icon: ShieldCheck },
];

const COMPANY_LINKS = [
  { title: "About DineLoop OS", desc: "Built for modern Indian restaurants & cafes", href: "#formats" },
  { title: "Owner & Staff Portal", desc: "Sign in with demo credentials", href: "/login" },
  { title: "Products & Solutions", desc: "Explore the unified hospitality suite", href: "#products" },
];

export function LandingNavbar() {
  const [openMenu, setOpenMenu] = useState<MenuKey>(null);
  const [activeCategory, setActiveCategory] = useState(PRODUCT_CATEGORIES[0]!.id);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 12);
    }
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpenMenu(null);
        setMobileOpen(false);
      }
    }
    function handleClickOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
      if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    };
  }, []);

  const currentCat =
    PRODUCT_CATEGORIES.find((c) => c.id === activeCategory) ?? PRODUCT_CATEGORIES[0]!;

  function handleOpen(key: MenuKey) {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setOpenMenu(key);
  }

  function handleDelayedClose() {
    if (closeTimerRef.current) clearTimeout(closeTimerRef.current);
    closeTimerRef.current = setTimeout(() => {
      setOpenMenu(null);
    }, 120);
  }

  function triggerClass(key: MenuKey) {
    const isActive = openMenu === key;
    return `inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-sm font-semibold transition-all duration-200 ${
      isActive
        ? "bg-white/90 text-emerald-900 shadow-[0_4px_16px_rgba(79,70,229,0.18),inset_0_1px_0_rgba(255,255,255,1)] ring-1 ring-emerald-200/80"
        : "text-slate-700 hover:bg-white/75 hover:text-emerald-900 hover:shadow-[0_2px_10px_rgba(79,70,229,0.12)]"
    }`;
  }

  return (
    <header
      ref={navRef}
      onMouseLeave={handleDelayedClose}
      onMouseEnter={() => {
        if (closeTimerRef.current) {
          clearTimeout(closeTimerRef.current);
          closeTimerRef.current = null;
        }
      }}
      className="fixed left-0 right-0 top-0 z-50 px-3 pt-3 sm:px-6"
    >
      <div
        className={`mx-auto flex h-16 max-w-6xl items-center justify-between rounded-2xl border px-5 transition-all duration-300 ${
          scrolled || openMenu
            ? "border-white/85 bg-white/82 shadow-[0_12px_36px_rgba(31,38,135,0.12),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md"
            : "border-white/70 bg-white/70 shadow-[0_8px_28px_rgba(31,38,135,0.07),inset_0_1px_0_rgba(255,255,255,0.9)] backdrop-blur-md"
        }`}
      >
        {/* Brand */}
        <Link
          href="/"
          onClick={() => setOpenMenu(null)}
          className="flex shrink-0 items-center gap-2.5"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-900 to-emerald-800 text-white shadow-md shadow-emerald-800/30">
            <UtensilsCrossed className="h-4 w-4" />
          </div>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
            DineLoop <span className="text-emerald-800">OS</span>
          </span>
        </Link>

        {/* Desktop Center Mega-Menu Triggers */}
        <nav className="hidden items-center gap-1 lg:flex">
          <button
            type="button"
            onMouseEnter={() => handleOpen("products")}
            onFocus={() => handleOpen("products")}
            onClick={() => setOpenMenu((prev) => (prev === "products" ? null : "products"))}
            className={triggerClass("products")}
          >
            Products
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                openMenu === "products" ? "rotate-180 text-emerald-800" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onMouseEnter={() => handleOpen("solutions")}
            onFocus={() => handleOpen("solutions")}
            onClick={() => setOpenMenu((prev) => (prev === "solutions" ? null : "solutions"))}
            className={triggerClass("solutions")}
          >
            Solutions
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                openMenu === "solutions" ? "rotate-180 text-emerald-800" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onMouseEnter={() => handleOpen("integrations")}
            onFocus={() => handleOpen("integrations")}
            onClick={() => setOpenMenu((prev) => (prev === "integrations" ? null : "integrations"))}
            className={triggerClass("integrations")}
          >
            Integrations
            <span className="rounded-full bg-orange-100/90 px-2 py-0.5 text-[10px] font-extrabold text-orange-700">
              10+
            </span>
          </button>

          <button
            type="button"
            onMouseEnter={() => handleOpen("resources")}
            onFocus={() => handleOpen("resources")}
            onClick={() => setOpenMenu((prev) => (prev === "resources" ? null : "resources"))}
            className={triggerClass("resources")}
          >
            Resources
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                openMenu === "resources" ? "rotate-180 text-emerald-800" : ""
              }`}
            />
          </button>

          <button
            type="button"
            onMouseEnter={() => handleOpen("company")}
            onFocus={() => handleOpen("company")}
            onClick={() => setOpenMenu((prev) => (prev === "company" ? null : "company"))}
            className={triggerClass("company")}
          >
            Company
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                openMenu === "company" ? "rotate-180 text-emerald-800" : ""
              }`}
            />
          </button>
        </nav>

        {/* Right Actions */}
        <div className="hidden items-center gap-2.5 lg:flex">
          <Link
            href="/dashboard/pos"
            className="rounded-xl border border-white/80 bg-white/75 px-3.5 py-2 text-xs font-bold text-slate-800 shadow-xs backdrop-blur-md transition hover:border-emerald-300 hover:bg-white hover:text-emerald-900"
          >
            Try the POS
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 px-4 py-2 text-xs font-bold text-white shadow-md shadow-emerald-800/30 transition hover:from-emerald-900 hover:to-emerald-700"
          >
            Launch Portal
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile Hamburger */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-white/80 bg-white/75 text-slate-700 backdrop-blur-md lg:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Desktop Glassmorphic Mega-Menu: Products */}
      {openMenu === "products" && (
        <div className="mx-auto mt-2.5 hidden max-w-6xl rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_24px_64px_rgba(31,38,135,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md lg:block">
          <div className="grid grid-cols-12 gap-6">
            <div className="col-span-4 space-y-1 border-r border-slate-200/60 pr-4">
              {PRODUCT_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onMouseEnter={() => setActiveCategory(cat.id)}
                  onClick={() => setActiveCategory(cat.id)}
                  className={`flex w-full items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition ${
                    cat.id === activeCategory
                      ? "bg-white/95 text-emerald-900 shadow-sm ring-1 ring-emerald-200/70"
                      : "text-slate-700 hover:bg-white/60"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span className="text-[11px] font-extrabold text-emerald-700">{cat.num}</span>
                    <span className="text-sm font-bold">{cat.label}</span>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 opacity-60" />
                </button>
              ))}
            </div>

            <div className="col-span-8 flex flex-col justify-between">
              <div>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <p className="text-sm font-extrabold text-slate-900">{currentCat.label}</p>
                    <p className="text-xs text-slate-500">{currentCat.tagline}</p>
                  </div>
                  <a
                    href="#journey"
                    onClick={() => setOpenMenu(null)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-emerald-800 hover:underline"
                  >
                    One order, start to finish
                    <ArrowRight className="h-3 w-3" />
                  </a>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  {currentCat.items.map((item) => {
                    const Icon = item.icon;
                    return (
                      <Link
                        key={item.title}
                        href={item.href}
                        onClick={() => setOpenMenu(null)}
                        className="group flex items-start gap-3 rounded-2xl border border-white/80 bg-white/65 p-3.5 shadow-2xs backdrop-blur-md transition hover:border-emerald-200 hover:bg-white/95 hover:shadow-md"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-900 to-emerald-800 text-white shadow-sm">
                          <Icon className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-slate-900 group-hover:text-emerald-900">
                            {item.title}
                          </p>
                          <p className="mt-0.5 text-xs text-slate-600">{item.desc}</p>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-2xl border border-white/80 bg-gradient-to-r from-emerald-700/10 to-orange-500/10 px-4 py-2.5 text-xs backdrop-blur-md">
                <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                  <Sparkles className="h-3.5 w-3.5 text-orange-500" />
                  DineLoop × WhatsApp Cloud API — automated birthday &amp; win-back offers
                </span>
                <Link
                  href="/r/brew-house-cafe"
                  onClick={() => setOpenMenu(null)}
                  className="font-extrabold text-emerald-900 hover:underline"
                >
                  Preview Guest QR →
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Glassmorphic Mega-Menu: Solutions */}
      {openMenu === "solutions" && (
        <div className="mx-auto mt-2.5 hidden max-w-6xl rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_24px_64px_rgba(31,38,135,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md lg:block">
          <div className="grid grid-cols-12 gap-8">
            <div className="col-span-7">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                By Format
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                {SOLUTION_FORMATS.map((fmt) => {
                  const Icon = fmt.icon;
                  return (
                    <Link
                      key={fmt.label}
                      href={fmt.href}
                      onClick={() => setOpenMenu(null)}
                      className="group flex items-center gap-3 rounded-2xl border border-white/80 bg-white/65 p-3 backdrop-blur-md transition hover:border-orange-200 hover:bg-white/95 hover:shadow-sm"
                    >
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-600 to-amber-500 text-white shadow-xs">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-slate-900 group-hover:text-orange-600">
                          {fmt.label}
                        </p>
                        <p className="text-[11px] text-slate-600">{fmt.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>

            <div className="col-span-5 border-l border-slate-200/60 pl-6">
              <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                By Role
              </p>
              <div className="space-y-1.5">
                {SOLUTION_ROLES.map((role) => (
                  <Link
                    key={role.label}
                    href={role.href}
                    onClick={() => setOpenMenu(null)}
                    className="block rounded-xl px-3 py-2 transition hover:bg-white/90 hover:shadow-2xs"
                  >
                    <p className="text-sm font-bold text-slate-900">{role.label}</p>
                    <p className="text-xs text-slate-600">{role.desc}</p>
                  </Link>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Desktop Glassmorphic Dropdown: Integrations */}
      {openMenu === "integrations" && (
        <div className="mx-auto mt-2.5 hidden max-w-6xl rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_24px_64px_rgba(31,38,135,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md lg:block">
          <div className="grid grid-cols-4 gap-4">
            {INTEGRATIONS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  onClick={() => setOpenMenu(null)}
                  className="group rounded-2xl border border-white/80 bg-white/65 p-4 backdrop-blur-md transition hover:border-emerald-200 hover:bg-white/95 hover:shadow-md"
                >
                  <div className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-xs">
                    <Icon className="h-4 w-4" />
                  </div>
                  <p className="mt-3 text-sm font-bold text-slate-900 group-hover:text-emerald-900">
                    {item.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Desktop Glassmorphic Dropdown: Resources */}
      {openMenu === "resources" && (
        <div className="mx-auto mt-2.5 hidden max-w-6xl rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_24px_64px_rgba(31,38,135,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md lg:block">
          <div className="grid grid-cols-4 gap-4">
            {RESOURCES.map((res) => {
              const Icon = res.icon;
              return (
                <Link
                  key={res.title}
                  href={res.href}
                  onClick={() => setOpenMenu(null)}
                  className="group rounded-2xl border border-white/80 bg-white/65 p-4 backdrop-blur-md transition hover:border-emerald-200 hover:bg-white/95 hover:shadow-md"
                >
                  <Icon className="h-5 w-5 text-emerald-800" />
                  <p className="mt-2.5 text-sm font-bold text-slate-900 group-hover:text-emerald-900">
                    {res.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-600">{res.desc}</p>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Desktop Glassmorphic Dropdown: Company */}
      {openMenu === "company" && (
        <div className="mx-auto mt-2.5 hidden max-w-6xl rounded-3xl border border-white/80 bg-white/75 p-6 shadow-[0_24px_64px_rgba(31,38,135,0.16),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-md lg:block">
          <div className="grid grid-cols-3 gap-4">
            {COMPANY_LINKS.map((item) => (
              <Link
                key={item.title}
                href={item.href}
                onClick={() => setOpenMenu(null)}
                className="group rounded-2xl border border-white/80 bg-white/65 p-4 backdrop-blur-md transition hover:border-emerald-200 hover:bg-white/95 hover:shadow-md"
              >
                <p className="text-sm font-bold text-slate-900 group-hover:text-emerald-900">
                  {item.title}
                </p>
                <p className="mt-1 text-xs text-slate-600">{item.desc}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Glass Drawer */}
      {mobileOpen && (
        <div className="mx-auto mt-2 max-w-6xl rounded-2xl border border-white/80 bg-white/85 px-5 py-4 shadow-xl backdrop-blur-2xl lg:hidden">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <a
                href="#journey"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-slate-800 shadow-2xs"
              >
                Order Flow
              </a>
              <a
                href="#five-products"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-slate-800 shadow-2xs"
              >
                5 Screens
              </a>
              <a
                href="#products"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-white/80 px-3 py-2 text-xs font-bold text-slate-800 shadow-2xs"
              >
                Products
              </a>
              <Link
                href="/r/brew-house-cafe"
                onClick={() => setMobileOpen(false)}
                className="rounded-xl bg-orange-50 px-3 py-2 text-xs font-bold text-orange-700"
              >
                Guest QR Menu
              </Link>
            </div>
            <div className="flex gap-2">
              <Link
                href="/dashboard/pos"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-xl border border-slate-200 bg-white py-2.5 text-center text-xs font-bold text-slate-800"
              >
                Try the POS
              </Link>
              <Link
                href="/login"
                onClick={() => setMobileOpen(false)}
                className="flex-1 rounded-xl bg-emerald-800 py-2.5 text-center text-xs font-bold text-white"
              >
                Launch Portal
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
