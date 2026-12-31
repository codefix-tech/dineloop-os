export type SubscriptionPlanId = "RETENTION" | "FULL_POS" | "CUSTOM";

export type PlanFeatureKey =
  | "CRM"
  | "CAMPAIGNS"
  | "REDEEM"
  | "TABLES"
  | "SETTINGS"
  | "POS"
  | "KDS"
  | "MENU"
  | "CASH"
  | "REPORTS"
  | "DELIVERY_GPS";

export interface PlanDefinition {
  id: SubscriptionPlanId;
  name: string;
  badge?: string;
  tagline: string;
  monthlyPriceInr: number | null; // null = Custom pricing or Coming Soon
  yearlyPriceInr: number | null;
  priceLabel?: string;
  priceSublabel?: string;
  comingSoon?: boolean;
  features: string[];
  allowedModules: PlanFeatureKey[];
  ctaLabel: string;
}

export const PLAN_LIST: PlanDefinition[] = [
  {
    id: "RETENTION",
    name: "Customer Retention",
    tagline: "Turn first-time diners into repeat regulars with automated WhatsApp & Email offers.",
    monthlyPriceInr: 1,
    yearlyPriceInr: 9999,
    features: [
      "QR Guest Opt-In Card & Welcome Offer",
      "AI-Personalized Birthday, Win-Back & Custom Messages",
      "WhatsApp & Email Discount Notifications",
      "Private Guests CRM (isolated to your restaurant)",
      "Campaign Offer Editor & Validity Controls",
      "Counter Coupon Redeemer",
      "Digital Menu Catalog, QR Ordering & AI Menu Assistant",
      "Live Kitchen Orders (KDS) & 80mm Auto-Print Bills",
    ],
    allowedModules: ["CRM", "CAMPAIGNS", "REDEEM", "TABLES", "MENU", "KDS", "SETTINGS"],
    ctaLabel: "Choose Retention",
  },
  {
    id: "FULL_POS",
    name: "Full Restaurant OS",
    badge: "Coming Soon",
    tagline: "Complete POS billing, Kitchen Display, QR ordering, live rider GPS & retention.",
    monthlyPriceInr: null,
    yearlyPriceInr: null,
    priceLabel: "Coming Soon",
    priceSublabel: "Early access pricing on launch",
    comingSoon: true,
    features: [
      "Everything in Customer Retention",
      "2-Column POS Billing + 5% GST + UPI Dynamic QR",
      "Kitchen Display (KDS) + Prep Timers + Shift Table",
      "QR Menu + Hinglish AI Menu Assistant",
      "Home Delivery + Live Map & Rider Phone GPS",
      "Expenses, Cash Drawer & Sales / GST Reports",
    ],
    allowedModules: [
      "CRM",
      "CAMPAIGNS",
      "REDEEM",
      "TABLES",
      "SETTINGS",
      "POS",
      "KDS",
      "MENU",
      "CASH",
      "REPORTS",
      "DELIVERY_GPS",
    ],
    ctaLabel: "Choose Full OS",
  },
  {
    id: "CUSTOM",
    name: "Custom / Enterprise",
    badge: "Multi-Outlet",
    tagline: "Tailored for restaurant chains, franchises & custom integrations.",
    monthlyPriceInr: null,
    yearlyPriceInr: null,
    priceLabel: "Custom",
    priceSublabel: "Starting ₹2,999/mo • Multi-outlet",
    features: [
      "Everything in Full Restaurant OS",
      "Multi-Outlet Central Dashboard & Role Control",
      "Dedicated WhatsApp Business Sender & Domain",
      "Custom Payment Gateway (PhonePe / Razorpay) & APIs",
      "Custom Reports, Branding & Tally / Accounting Export",
      "Priority Onboarding, Staff Training & 24/7 Support",
    ],
    allowedModules: [
      "CRM",
      "CAMPAIGNS",
      "REDEEM",
      "TABLES",
      "SETTINGS",
      "POS",
      "KDS",
      "MENU",
      "CASH",
      "REPORTS",
      "DELIVERY_GPS",
    ],
    ctaLabel: "Contact Sales",
  },
];

export const PLANS_BY_ID: Record<SubscriptionPlanId, PlanDefinition> = {
  RETENTION: PLAN_LIST[0]!,
  FULL_POS: PLAN_LIST[1]!,
  CUSTOM: PLAN_LIST[2]!,
};

export function canAccessModule(
  plan: SubscriptionPlanId,
  moduleKey: PlanFeatureKey,
): boolean {
  return PLANS_BY_ID[plan].allowedModules.includes(moduleKey);
}

const ROUTE_TO_MODULE: Array<{ prefix: string; moduleKey: PlanFeatureKey }> = [
  { prefix: "/dashboard/pos", moduleKey: "POS" },
  { prefix: "/dashboard/orders", moduleKey: "KDS" },
  { prefix: "/dashboard/menu", moduleKey: "MENU" },
  { prefix: "/dashboard/cash", moduleKey: "CASH" },
  { prefix: "/dashboard/reports", moduleKey: "REPORTS" },
  { prefix: "/dashboard/customers", moduleKey: "CRM" },
  { prefix: "/dashboard/campaigns", moduleKey: "CAMPAIGNS" },
  { prefix: "/dashboard/redeem", moduleKey: "REDEEM" },
  { prefix: "/dashboard/tables", moduleKey: "TABLES" },
  { prefix: "/dashboard/settings", moduleKey: "SETTINGS" },
];

export function getModuleForHref(href: string): PlanFeatureKey | null {
  const found = ROUTE_TO_MODULE.find((entry) => href.startsWith(entry.prefix));
  return found?.moduleKey ?? null;
}

export function isHrefUnlocked(plan: SubscriptionPlanId, href: string): boolean {
  const moduleKey = getModuleForHref(href);
  if (!moduleKey) return true;
  return canAccessModule(plan, moduleKey);
}
