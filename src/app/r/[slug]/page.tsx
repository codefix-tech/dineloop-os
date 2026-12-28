import { notFound } from "next/navigation";
import { UtensilsCrossed } from "lucide-react";
import { db } from "@/server/db";
import { canAccessModule } from "@/lib/plans";
import { OptInCard } from "@/components/qr-menu/opt-in-card";
import { AiMenuAssistant } from "@/components/qr-menu/ai-menu-assistant";
import { MenuOrderClient } from "@/components/qr-menu/menu-order-client";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ table?: string }>;
}

export default async function PublicQrMenuPage({ params, searchParams }: PageProps) {
  const { slug } = await params;
  const { table: tableToken } = await searchParams;

  const restaurant = await db.restaurant.findFirst({
    where: { slug, isActive: true },
    include: {
      menuItems: {
        where: { isAvailable: true },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      },
      tables: tableToken
        ? { where: { qrToken: tableToken }, take: 1 }
        : false,
    },
  });

  if (!restaurant) {
    notFound();
  }

  const activeTable = Array.isArray(restaurant.tables) ? restaurant.tables[0] : undefined;

  return (
    <main className="mx-auto max-w-xl px-4 pb-24 pt-6">
      <header className="flex items-center justify-between border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-amber-400">
            <UtensilsCrossed className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{restaurant.name}</h1>
            <p className="text-xs text-slate-500">Digital Menu, Ordering &amp; Rewards</p>
          </div>
        </div>
        {activeTable && (
          <span className="rounded-full bg-slate-200 px-3 py-1 text-xs font-semibold text-slate-800">
            {activeTable.label}
          </span>
        )}
      </header>

      <section className="mt-5">
        <OptInCard
          restaurantSlug={restaurant.slug}
          restaurantName={restaurant.name}
          tableToken={activeTable?.qrToken}
        />
      </section>

      <section className="mt-4">
        <AiMenuAssistant restaurantSlug={restaurant.slug} />
      </section>

      <section className="mt-8">
        <MenuOrderClient
          restaurantSlug={restaurant.slug}
          restaurantName={restaurant.name}
          upiId={restaurant.upiId}
          paymentQrDataUrl={restaurant.paymentQrDataUrl}
          orderingEnabled={canAccessModule(restaurant.plan, "POS")}
          tableToken={activeTable?.qrToken}
          tableLabel={activeTable?.label}
          items={restaurant.menuItems.map((m) => ({
            id: m.id,
            category: m.category,
            name: m.name,
            description: m.description,
            pricePaise: m.pricePaise,
            isVeg: m.isVeg,
          }))}
        />
      </section>
    </main>
  );
}
