import { db } from "@/server/db";
import { requireTenantSession } from "@/server/auth";
import {
  DEFAULT_CAMPAIGN_CONFIGS,
  type CampaignConfigDTO,
  type EditableCampaignType,
} from "@/lib/campaign-templates";
import { CampaignTemplatesEditor } from "@/components/dashboard/campaign-templates-editor";

export const dynamic = "force-dynamic";

export default async function CampaignsPage() {
  const session = await requireTenantSession(["OWNER", "MANAGER"]);

  const [restaurant, savedConfigs, logs] = await Promise.all([
    db.restaurant.findUnique({
      where: { id: session.restaurantId },
      select: { name: true },
    }),
    db.campaignConfig.findMany({
      where: { restaurantId: session.restaurantId },
      select: {
        type: true,
        enabled: true,
        offerLabel: true,
        validDays: true,
        messageTemplate: true,
      },
    }),
    db.messageLog.findMany({
      where: { restaurantId: session.restaurantId },
      include: {
        customer: { select: { name: true, phoneE164: true } },
      },
      orderBy: { sentAt: "desc" },
      take: 50,
    }),
  ]);

  const initialConfigs: Record<EditableCampaignType, CampaignConfigDTO> = {
    WELCOME: { ...DEFAULT_CAMPAIGN_CONFIGS.WELCOME },
    BIRTHDAY: { ...DEFAULT_CAMPAIGN_CONFIGS.BIRTHDAY },
    WINBACK: { ...DEFAULT_CAMPAIGN_CONFIGS.WINBACK },
  };

  for (const row of savedConfigs) {
    if (row.type === "WELCOME" || row.type === "BIRTHDAY" || row.type === "WINBACK") {
      initialConfigs[row.type] = {
        type: row.type,
        enabled: row.enabled,
        offerLabel: row.offerLabel,
        validDays: row.validDays,
        messageTemplate: row.messageTemplate,
      };
    }
  }

  const statusCounts = {
    SENT: 0,
    DELIVERED: 0,
    READ: 0,
    FAILED: 0,
    QUEUED: 0,
  };
  for (const log of logs) {
    statusCounts[log.status] += 1;
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Automated Campaigns</h1>
        <p className="text-sm text-slate-500">
          Customize Welcome, Birthday, and 30-day Win-Back offers and track recent WhatsApp dispatches.
        </p>
      </div>

      <CampaignTemplatesEditor
        restaurantName={restaurant?.name ?? "Your Restaurant"}
        initialConfigs={initialConfigs}
        canEdit={session.role === "OWNER" || session.role === "MANAGER"}
      />

      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-bold text-slate-900">Recent Dispatches</h2>
          <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-amber-800">
              Sent: {statusCounts.SENT}
            </span>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-emerald-700">
              Delivered: {statusCounts.DELIVERED}
            </span>
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-teal-700">
              Read: {statusCounts.READ}
            </span>
            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-red-700">
              Failed: {statusCounts.FAILED}
            </span>
          </div>
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">Guest</th>
              <th className="px-4 py-3">Campaign</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Sent At</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-slate-500">
                  No messages dispatched yet.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{log.customer.name}</div>
                    <div className="font-mono text-xs text-slate-500">{log.customer.phoneE164}</div>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700">{log.campaignType}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        log.status === "FAILED"
                          ? "bg-red-50 text-red-700"
                          : log.status === "READ" || log.status === "DELIVERED"
                            ? "bg-emerald-50 text-emerald-700"
                            : log.status === "QUEUED"
                              ? "bg-slate-100 text-slate-600"
                              : "bg-amber-50 text-amber-800"
                      }`}
                    >
                      {log.status === "READ"
                        ? "Read ✓✓"
                        : log.status === "DELIVERED"
                          ? "Delivered ✓✓"
                          : log.status === "SENT"
                            ? "Sent ✓"
                            : log.status === "FAILED"
                              ? "Not Delivered"
                              : "Queued"}
                    </span>
                    {log.status === "FAILED" && log.errorCode && (
                      <div className="mt-1 max-w-xs text-[11px] text-slate-500">
                        {log.errorCode.includes("131026") || log.errorCode.includes("131049")
                          ? "Guest number unreachable or frequency capped"
                          : "Delivery issue — contact DineLoop support if repeated"}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-500">
                    {log.sentAt.toLocaleString("en-IN")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </main>
  );
}
