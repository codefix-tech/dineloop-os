import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { requireTenantSession } from "@/server/auth";
import { SettingsPanel } from "@/components/dashboard/settings-panel";

export const dynamic = "force-dynamic";

export default async function DashboardSettingsPage() {
  const session = await requireTenantSession(["OWNER", "MANAGER"]);

  const [restaurant, members] = await Promise.all([
    db.restaurant.findUnique({
      where: { id: session.restaurantId },
      select: {
        name: true,
        slug: true,
        phone: true,
        address: true,
        gstNumber: true,
        gstPercent: true,
        upiId: true,
        paymentQrDataUrl: true,
        timezone: true,
        whatsappPhoneId: true,
        googleReviewUrl: true,
        logoDataUrl: true,
        contactEmail: true,
        printerName: true,
        billPaperWidth: true,
        billFooterText: true,
      },
    }),
    db.restaurantMember.findMany({
      where: { restaurantId: session.restaurantId },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  if (!restaurant) {
    notFound();
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Settings &amp; Team</h1>
        <p className="text-sm text-slate-500">
          Manage your restaurant profile, GSTIN invoice details, WhatsApp ID, and staff accounts.
        </p>
      </div>
      <SettingsPanel
        restaurant={restaurant}
        members={members}
        canEditSettings={session.role === "OWNER" || session.role === "MANAGER"}
        canManageStaff={session.role === "OWNER"}
      />
    </main>
  );
}
