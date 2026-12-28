"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  MonitorSmartphone,
  ChefHat,
  QrCode,
  UtensilsCrossed,
  Users,
  MessageSquareHeart,
  TicketCheck,
  BarChart3,
  Settings,
  Wallet,
  CreditCard,
  Lock,
} from "lucide-react";
import { isHrefUnlocked, type SubscriptionPlanId } from "@/lib/plans";

type Role = "OWNER" | "MANAGER" | "STAFF";

interface NavItem {
  href: string;
  label: string;
  icon: typeof LayoutDashboard;
  activeBg: string;
  iconTint: string;
  roles: Role[];
}

const NAV_GROUPS: Array<{ title: string; items: NavItem[] }> = [
  {
    title: "Operations",
    items: [
      { href: "/dashboard", label: "Overview", icon: LayoutDashboard, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER", "STAFF"] },
      { href: "/dashboard/pos", label: "POS Billing", icon: MonitorSmartphone, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER", "STAFF"] },
      { href: "/dashboard/orders", label: "Kitchen (KDS)", icon: ChefHat, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER", "STAFF"] },
      { href: "/dashboard/tables", label: "Tables & QRs", icon: QrCode, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER", "STAFF"] },
    ],
  },
  {
    title: "Menu & CRM",
    items: [
      { href: "/dashboard/menu", label: "Menu Catalog", icon: UtensilsCrossed, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER", "STAFF"] },
      { href: "/dashboard/customers", label: "Guests CRM", icon: Users, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER"] },
      { href: "/dashboard/campaigns", label: "Campaigns", icon: MessageSquareHeart, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER"] },
      { href: "/dashboard/redeem", label: "Redeem Coupon", icon: TicketCheck, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER", "STAFF"] },
    ],
  },
  {
    title: "Business",
    items: [
      { href: "/dashboard/cash", label: "Cash Drawer", icon: Wallet, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER"] },
      { href: "/dashboard/reports", label: "Sales Reports", icon: BarChart3, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER"] },
      { href: "/dashboard/billing", label: "Plans & Billing", icon: CreditCard, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER"] },
      { href: "/dashboard/settings", label: "Settings", icon: Settings, activeBg: "from-emerald-900 to-emerald-800 shadow-emerald-900/15", iconTint: "text-emerald-800", roles: ["OWNER", "MANAGER"] },
    ],
  },
];

export function SidebarNav({
  role,
  plan = "FULL_POS",
}: {
  role: Role;
  plan?: SubscriptionPlanId;
}) {
  const pathname = usePathname();

  return (
    <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-4">
      {NAV_GROUPS.map((group) => {
        const visibleItems = group.items.filter((item) => item.roles.includes(role));
        if (visibleItems.length === 0) return null;

        return (
          <div key={group.title}>
            <p className="px-3 text-[10px] font-extrabold uppercase tracking-widest text-slate-400">
              {group.title}
            </p>
            <div className="mt-2 space-y-1">
              {visibleItems.map((item) => {
                const Icon = item.icon;
                const unlocked = isHrefUnlocked(plan, item.href);
                const isActive =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    prefetch={true}
                    className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-all duration-150 ${
                      isActive
                        ? `bg-gradient-to-r text-white shadow-md ${item.activeBg}`
                        : unlocked
                          ? "text-slate-600 hover:bg-white/90 hover:text-slate-900 hover:shadow-2xs"
                          : "text-slate-400 hover:bg-slate-50 hover:text-slate-600"
                    }`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition ${
                        isActive
                          ? "bg-white/20 text-white"
                          : `bg-slate-100/90 ${unlocked ? item.iconTint : "text-slate-400"} group-hover:scale-105`
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="flex-1 truncate">{item.label}</span>
                    {!unlocked && <Lock className="h-3.5 w-3.5 shrink-0 text-slate-400" />}
                  </Link>
                );
              })}
            </div>
          </div>
        );
      })}
    </nav>
  );
}
