import Link from "next/link";
import { UtensilsCrossed, MonitorSmartphone, QrCode, MessageSquareHeart, Lock } from "lucide-react";
import { requireTenantSession, getRestaurantSubscription } from "@/server/auth";
import { env } from "@/lib/env";
import { canAccessModule, PLANS_BY_ID } from "@/lib/plans";
import { BillingPanel } from "@/components/dashboard/billing-panel";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { MobileNavDrawer } from "@/components/dashboard/mobile-nav-drawer";
import { LogoutButton } from "@/components/dashboard/logout-button";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await requireTenantSession();
  const sub = await getRestaurantSubscription(session.restaurantId);
  const currentPlan = sub.plan;
  const planMeta = PLANS_BY_ID[currentPlan];

  if (sub.subscriptionStatus !== "ACTIVE") {
    const razorpayKeyId =
      process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || env.RAZORPAY_KEY_ID || "";

    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-orange-50 px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-6">
          <header className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-orange-500 text-white">
                <UtensilsCrossed className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">DineLoop OS</p>
                <p className="text-[11px] font-semibold text-amber-700">
                  Payment Pending • {sub.name}
                </p>
              </div>
            </div>
            <div className="w-32">
              <LogoutButton />
            </div>
          </header>

          <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950">
            <Lock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-bold">Complete payment to unlock your dashboard</p>
              <p className="mt-0.5 text-xs text-amber-900/80">
                Your <strong>{sub.name}</strong> workspace is created, but access stays locked until your subscription payment is verified via Razorpay.
              </p>
            </div>
          </div>

          <BillingPanel
            currentPlan={currentPlan}
            isOwner={session.role === "OWNER"}
            restaurantName={sub.name}
            razorpayKeyId={razorpayKeyId}
            subscriptionPending={true}
            autoCheckoutPlan={currentPlan}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative flex min-h-screen text-slate-900"
      style={{
        background:
          "radial-gradient(circle at 0% 0%, rgba(199,210,254,0.35), transparent 40%), radial-gradient(circle at 100% 100%, rgba(254,215,170,0.30), transparent 42%), #f8fafc",
      }}
    >
      {/* Clean Sidebar */}
      <aside className="relative z-10 hidden w-64 shrink-0 flex-col border-r border-slate-200/80 bg-white/95 shadow-[4px_0_24px_rgba(31,38,135,0.03)] md:flex print:hidden">
        <div className="flex h-16 items-center gap-3 border-b border-slate-100/80 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 via-violet-600 to-orange-500 text-white shadow-md shadow-indigo-500/25">
            <UtensilsCrossed className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-extrabold tracking-tight text-slate-900">
              DineLoop <span className="bg-gradient-to-r from-indigo-600 to-orange-500 bg-clip-text text-transparent">OS</span>
            </p>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
              POS &amp; Retention
            </p>
          </div>
        </div>

        <SidebarNav role={session.role} plan={currentPlan} />

        <div className="space-y-2 border-t border-slate-100/80 p-4">
          <div className="flex items-center justify-between px-1 text-[11px]">
            <span className="font-semibold text-slate-400">Plan</span>
            <Link
              href="/dashboard/billing"
              className="rounded-full bg-amber-50 px-2 py-0.5 font-extrabold text-amber-800 hover:bg-amber-100"
            >
              {planMeta.name}
            </Link>
          </div>
          <div className="flex items-center justify-between px-1 text-[11px]">
            <span className="font-semibold text-slate-400">Access Role</span>
            <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-extrabold text-indigo-700">
              {session.role}
            </span>
          </div>
          <LogoutButton />
        </div>
      </aside>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        {/* Lightweight Sticky Top Header */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200/80 bg-white/95 px-4 shadow-[0_2px_12px_rgba(15,23,42,0.03)] sm:px-6 print:hidden">
          <div className="flex items-center gap-2.5 md:hidden">
            <MobileNavDrawer role={session.role} plan={currentPlan} />
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-xs">
              <UtensilsCrossed className="h-4 w-4" />
            </div>
            <span className="font-extrabold text-slate-900">DineLoop</span>
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.7)]" />
            <span className="text-xs font-bold text-slate-600">
              Live Restaurant Operations &amp; Guest CRM
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              href="/dashboard/tables"
              className="hidden items-center gap-1.5 rounded-xl border border-emerald-200/80 bg-emerald-50/80 px-3.5 py-2 text-xs font-bold text-emerald-700 transition hover:bg-emerald-100 sm:inline-flex"
            >
              <QrCode className="h-3.5 w-3.5" />
              Table QRs
            </Link>
            {canAccessModule(currentPlan, "POS") ? (
              <Link
                href="/dashboard/pos"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:opacity-95 sm:px-4"
              >
                <MonitorSmartphone className="h-3.5 w-3.5" />
                <span>POS</span>
              </Link>
            ) : (
              <Link
                href="/dashboard/campaigns"
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-indigo-600 via-violet-600 to-orange-500 px-3.5 py-2 text-xs font-bold text-white shadow-md shadow-indigo-500/20 transition hover:opacity-95 sm:px-4"
              >
                <MessageSquareHeart className="h-3.5 w-3.5" />
                <span>Campaigns</span>
              </Link>
            )}
          </div>
        </header>

        <div className="flex-1 overflow-x-hidden">{children}</div>
      </div>
    </div>
  );
}
