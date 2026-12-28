import Link from "next/link";
import {
  Users,
  Repeat,
  TicketCheck,
  Cake,
  MonitorSmartphone,
  ChefHat,
  QrCode,
  MessageSquareHeart,
  ArrowRight,
  Sparkles,
  ExternalLink,
} from "lucide-react";
import { db } from "@/server/db";
import { requireTenantSession, getRestaurantPlan, hasRole, type MemberRole } from "@/server/auth";
import { canAccessModule, type PlanFeatureKey } from "@/lib/plans";

export const dynamic = "force-dynamic";

export default async function DashboardOverviewPage() {
  const session = await requireTenantSession();
  const currentPlan = await getRestaurantPlan(session.restaurantId);

  const [
    restaurant,
    totalCustomers,
    repeatCustomers,
    redeemedCoupons,
    birthdayCount,
    recentCustomers,
    openOrdersCount,
  ] = await Promise.all([
    db.restaurant.findUnique({
      where: { id: session.restaurantId },
      select: { name: true, slug: true },
    }),
    db.customer.count({ where: { restaurantId: session.restaurantId } }),
    db.customer.count({
      where: { restaurantId: session.restaurantId, visitCount: { gt: 1 } },
    }),
    db.coupon.count({
      where: { restaurantId: session.restaurantId, redeemedAt: { not: null } },
    }),
    db.customer.count({
      where: { restaurantId: session.restaurantId, dob: { not: null } },
    }),
    db.customer.findMany({
      where: { restaurantId: session.restaurantId },
      orderBy: { lastVisitAt: "desc" },
      take: 6,
      select: { id: true, name: true, phoneE164: true, visitCount: true, lastVisitAt: true },
    }),
    db.order.count({
      where: {
        restaurantId: session.restaurantId,
        status: { in: ["PENDING", "PREPARING", "READY"] },
      },
    }),
  ]);

  const stats = [
    {
      label: "Captured Guests",
      value: totalCustomers,
      sub: "Via table QR opt-ins",
      icon: Users,
      pedestal: "from-amber-600 to-amber-500 shadow-amber-600/15",
      tint: "from-orange-50/80 to-white/90 border-orange-100/80",
    },
    {
      label: "Repeat Visitors",
      value: repeatCustomers,
      sub: "2+ visits logged",
      icon: Repeat,
      pedestal: "from-emerald-500 to-teal-500 shadow-emerald-500/25",
      tint: "from-emerald-50/80 to-white/90 border-emerald-100/80",
    },
    {
      label: "Coupons Redeemed",
      value: redeemedCoupons,
      sub: "Verified at counter",
      icon: TicketCheck,
      pedestal: "from-emerald-900 to-emerald-800 shadow-emerald-900/15",
      tint: "from-emerald-50/80 to-white/90 border-emerald-100/80",
    },
    {
      label: "Birthdays Saved",
      value: birthdayCount,
      sub: "Auto WhatsApp ready",
      icon: Cake,
      pedestal: "from-slate-800 to-slate-700 shadow-slate-900/10",
      tint: "from-rose-50/80 to-white/90 border-rose-100/80",
    },
  ];

  const allQuickActions: Array<{
    title: string;
    desc: string;
    href: string;
    icon: typeof MonitorSmartphone;
    gradient: string;
    moduleKey: PlanFeatureKey;
    roles?: MemberRole[];
  }> = [
    {
      title: "POS Billing",
      desc: "Punch Dine-In & Takeaway bills",
      href: "/dashboard/pos",
      icon: MonitorSmartphone,
      gradient: "from-amber-600 to-amber-500",
      moduleKey: "POS",
    },
    {
      title: "Kitchen (KDS)",
      desc: `${openOrdersCount} active order(s) in queue`,
      href: "/dashboard/orders",
      icon: ChefHat,
      gradient: "from-slate-800 to-slate-700",
      moduleKey: "KDS",
    },
    {
      title: "Tables & QRs",
      desc: "Print QR tents & add tables",
      href: "/dashboard/tables",
      icon: QrCode,
      gradient: "from-emerald-500 to-teal-500",
      moduleKey: "TABLES",
    },
    {
      title: "WhatsApp CRM",
      desc: "Edit Welcome & Birthday offers",
      href: "/dashboard/campaigns",
      icon: MessageSquareHeart,
      gradient: "from-emerald-900 to-emerald-800",
      moduleKey: "CAMPAIGNS",
      roles: ["OWNER", "MANAGER"],
    },
    {
      title: "Guests CRM",
      desc: "View captured guest opt-ins",
      href: "/dashboard/customers",
      icon: Users,
      gradient: "from-emerald-800 to-emerald-700",
      moduleKey: "CRM",
      roles: ["OWNER", "MANAGER"],
    },
    {
      title: "Redeem Coupon",
      desc: "Verify guest discount codes",
      href: "/dashboard/redeem",
      icon: TicketCheck,
      gradient: "from-emerald-900 to-emerald-800",
      moduleKey: "REDEEM",
    },
  ];

  const quickActions = allQuickActions
    .filter(
      (a) =>
        canAccessModule(currentPlan, a.moduleKey) &&
        hasRole(session.role, a.roles),
    )
    .slice(0, 4);

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      {/* Vibrant Welcome Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-white/50 bg-gradient-to-r from-emerald-900 to-emerald-800 p-7 text-white shadow-xl shadow-emerald-900/15">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/15 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-amber-200" />
              Live Restaurant Command Center
            </span>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
              {restaurant?.name ?? "Restaurant"} Overview
            </h1>
            <p className="mt-1 text-sm text-emerald-100">
              Monitor walk-ins, kitchen speed, repeat visits, and automated offers at a glance.
            </p>
          </div>
          {restaurant?.slug && (
            <Link
              href={`/r/${restaurant.slug}`}
              target="_blank"
              className="inline-flex items-center gap-2 rounded-2xl border border-white/70 bg-white/95 px-4 py-2.5 text-xs font-extrabold text-emerald-900 shadow-md transition hover:-translate-y-0.5 hover:bg-white"
            >
              Open Live QR Menu
              <ExternalLink className="h-3.5 w-3.5" />
            </Link>
          )}
        </div>
      </section>

      {/* Vibrant KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.label}
              className={`rounded-2xl border bg-gradient-to-br p-5 shadow-sm backdrop-blur-xl transition hover:-translate-y-0.5 hover:shadow-md ${stat.tint}`}
            >
              <div className="flex items-start justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {stat.label}
                </span>
                <span
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md ${stat.pedestal}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
              </div>
              <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{stat.value}</p>
              <p className="mt-0.5 text-xs font-medium text-slate-500">{stat.sub}</p>
            </div>
          );
        })}
      </section>

      {/* Quick Action Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickActions.map((act) => {
          const Icon = act.icon;
          return (
            <Link
              key={act.title}
              href={act.href}
              className="group flex items-center justify-between rounded-2xl border border-white/80 bg-white/80 p-4 shadow-xs backdrop-blur-md transition hover:-translate-y-0.5 hover:border-emerald-200 hover:bg-white hover:shadow-md"
            >
              <div className="flex items-center gap-3">
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-sm ${act.gradient}`}
                >
                  <Icon className="h-4.5 w-4.5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-slate-900">{act.title}</p>
                  <p className="text-[11px] text-slate-500">{act.desc}</p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-emerald-800" />
            </Link>
          );
        })}
      </section>

      {/* Recent Guest Check-ins */}
      <section className="rounded-3xl border border-white/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">Recent Guest Check-ins</h2>
            <p className="text-xs text-slate-500">Latest walk-ins captured via your table QR codes.</p>
          </div>
          <Link
            href="/dashboard/customers"
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-3 py-1.5 text-xs font-bold text-emerald-900 transition hover:bg-emerald-100"
          >
            View all
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>

        {recentCustomers.length === 0 ? (
          <div className="mt-5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-sm font-semibold text-slate-700">No guests captured yet</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Print your Table QRs to start collecting WhatsApp opt-ins and birthdays.
            </p>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="py-2.5">Guest</th>
                  <th className="py-2.5">WhatsApp</th>
                  <th className="py-2.5">Visits</th>
                  <th className="py-2.5 text-right">Last Visit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentCustomers.map((c) => (
                  <tr key={c.id} className="transition hover:bg-emerald-50/40">
                    <td className="py-3">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-emerald-800 to-emerald-700 text-xs font-bold text-white shadow-xs">
                          {c.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="font-semibold text-slate-900">{c.name}</span>
                      </div>
                    </td>
                    <td className="py-3 font-mono text-xs text-slate-600">{c.phoneE164}</td>
                    <td className="py-3">
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        {c.visitCount} {c.visitCount === 1 ? "visit" : "visits"}
                      </span>
                    </td>
                    <td className="py-3 text-right text-xs font-medium text-slate-500">
                      {c.lastVisitAt.toLocaleDateString("en-IN")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
