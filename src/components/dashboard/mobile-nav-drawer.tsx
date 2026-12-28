"use client";

import { useState } from "react";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { SidebarNav } from "@/components/dashboard/sidebar-nav";
import { LogoutButton } from "@/components/dashboard/logout-button";
import type { SubscriptionPlanId } from "@/lib/plans";

type Role = "OWNER" | "MANAGER" | "STAFF";

export function MobileNavDrawer({
  role,
  plan = "FULL_POS",
}: {
  role: Role;
  plan?: SubscriptionPlanId;
}) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white/90 text-slate-700 shadow-2xs"
      >
        <Menu className="h-5 w-5" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setOpen(false)}
          />

          <aside className="relative z-10 flex h-full w-72 max-w-[82vw] flex-col bg-white/95 shadow-2xl backdrop-blur-2xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <BrandLogo href={null} size="sm" />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto" onClick={() => setOpen(false)}>
              <SidebarNav role={role} plan={plan} />
            </div>

            <div className="space-y-2 border-t border-slate-100 p-4">
              <div className="flex items-center justify-between px-1 text-[11px]">
                <span className="font-semibold text-slate-400">Access Role</span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-extrabold text-emerald-900">
                  {role}
                </span>
              </div>
              <LogoutButton />
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
