import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { env } from "@/lib/env";
import { requireTenantSession } from "@/server/auth";
import { TableQrGrid } from "@/components/dashboard/table-qr-grid";

export const dynamic = "force-dynamic";

export default async function DashboardTablesPage() {
  const session = await requireTenantSession();

  const restaurant = await db.restaurant.findUnique({
    where: { id: session.restaurantId },
    include: { tables: { orderBy: { label: "asc" } } },
  });

  if (!restaurant) {
    notFound();
  }

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col px-6 py-6 md:h-[calc(100vh-4rem)] md:overflow-hidden print:m-0 print:block print:h-auto print:max-w-none print:overflow-visible print:p-4">
      <TableQrGrid
        restaurantName={restaurant.name}
        restaurantSlug={restaurant.slug}
        logoDataUrl={restaurant.logoDataUrl ?? null}
        baseUrl={env.NEXT_PUBLIC_APP_URL}
        tables={restaurant.tables.map((t) => ({
          id: t.id,
          label: t.label,
          qrToken: t.qrToken,
        }))}
      />
    </main>
  );
}
