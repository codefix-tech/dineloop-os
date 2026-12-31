import { notFound } from "next/navigation";
import { BrandMark } from "@/components/brand-logo";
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
    <main className="mx-auto w-full max-w-4xl overflow-x-hidden px-3 pb-28 pt-4 sm:px-6 sm:pt-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex min-w-0 items-center gap-3">
          {restaurant.logoDataUrl ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={restaurant.logoDataUrl}
              alt={restaurant.name}
              className="h-10 w-10 shrink-0 rounded-xl border border-slate-200 bg-white object-cover shadow-xs sm:h-11 sm:w-11"
            />
          ) : (
            <BrandMark className="h-10 w-10 shrink-0 shadow-xs sm:h-11 sm:w-11" />
          )}
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold text-slate-900 sm:text-xl">
              {restaurant.name}
            </h1>
            <p className="text-xs text-slate-500">Digital Menu, Ordering &amp; Rewards</p>
          </div>
        </div>
        {activeTable && (
          <span className="shrink-0 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900">
            {activeTable.label}
          </span>
        )}
      </header>

      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12 lg:items-start">
        <section className="lg:col-span-7">
          <OptInCard
            restaurantSlug={restaurant.slug}
            restaurantName={restaurant.name}
            tableToken={activeTable?.qrToken}
          />
        </section>

        <section className="lg:col-span-5">
          <AiMenuAssistant restaurantSlug={restaurant.slug} />
        </section>
      </div>

      <section className="mt-6 sm:mt-8">
        <MenuOrderClient
          restaurantSlug={restaurant.slug}
          restaurantName={restaurant.name}
          upiId={restaurant.upiId}
          paymentQrDataUrl={restaurant.paymentQrDataUrl}
          orderingEnabled={canAccessModule(restaurant.plan, "KDS")}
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

      {restaurant.googleReviewUrl && (
        <section className="mt-8">
          <a
            href={restaurant.googleReviewUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3.5 text-xs transition hover:border-amber-300 hover:bg-amber-50"
          >
            <div>
              <p className="font-bold text-slate-900">
                Enjoyed dining at {restaurant.name}?
              </p>
              <p className="mt-0.5 text-slate-600">
                Support us with a quick 5-star review on Google Maps.
              </p>
            </div>
            <span className="shrink-0 rounded-xl bg-emerald-900 px-3 py-2 font-bold text-white">
              Review ★
            </span>
          </a>
        </section>
      )}
    </main>
  );
}
