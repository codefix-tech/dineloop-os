import Link from "next/link";
import { Users, Search } from "lucide-react";
import { db } from "@/server/db";
import { requireTenantSession } from "@/server/auth";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 50;

interface PageProps {
  searchParams: Promise<{ q?: string; page?: string }>;
}

const AVATAR_GRADIENTS = [
  "from-emerald-800 to-emerald-700",
  "from-amber-600 to-amber-500",
  "from-emerald-500 to-teal-500",
  "from-slate-800 to-slate-700",
  "from-emerald-500 to-blue-500",
];

export default async function CustomersPage({ searchParams }: PageProps) {
  const session = await requireTenantSession(["OWNER", "MANAGER"]);
  const { q, page: pageParam } = await searchParams;
  const query = q?.trim() || "";
  const page = Math.max(1, Number.parseInt(pageParam || "1", 10) || 1);
  const whereClause = {
    restaurantId: session.restaurantId,
    ...(query
      ? {
          OR: [
            { name: { contains: query, mode: "insensitive" as const } },
            { phoneE164: { contains: query } },
          ],
        }
      : {}),
  };

  const [restaurant, totalCount, customers] = await Promise.all([
    db.restaurant.findUnique({
      where: { id: session.restaurantId },
      select: { name: true },
    }),
    db.customer.count({ where: whereClause }),
    db.customer.findMany({
      where: whereClause,
      orderBy: { lastVisitAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-800 to-emerald-700 text-white shadow-md shadow-emerald-900/15">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-900">Guests CRM</h1>
            <p className="text-sm text-slate-500">
              {restaurant?.name ? `${restaurant.name} — ` : ""}Guests who opted in via your table QR codes ({totalCount} total).
            </p>
          </div>
        </div>

        <form className="flex gap-2">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="Search name or phone..."
              className="rounded-xl border border-slate-200 bg-white/90 py-2 pl-9 pr-3 text-sm shadow-2xs outline-none focus:border-emerald-700"
            />
          </div>
          <button
            type="submit"
            className="rounded-xl bg-gradient-to-r from-emerald-900 to-emerald-800 px-4 py-2 text-sm font-bold text-white shadow-sm hover:from-emerald-900 hover:to-emerald-700"
          >
            Search
          </button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-3xl border border-white/80 bg-white/85 shadow-sm backdrop-blur-xl">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-5 py-3.5">Guest</th>
              <th className="px-5 py-3.5">WhatsApp</th>
              <th className="px-5 py-3.5">Birthday</th>
              <th className="px-5 py-3.5">Visits</th>
              <th className="px-5 py-3.5">Status</th>
              <th className="px-5 py-3.5 text-right">Last Visit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {customers.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-5 py-10 text-center text-slate-500">
                  No matching guests found.
                </td>
              </tr>
            ) : (
              customers.map((c, idx) => (
                <tr key={c.id} className="transition hover:bg-emerald-50/40">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-2.5">
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gradient-to-br text-xs font-bold text-white shadow-xs ${AVATAR_GRADIENTS[idx % AVATAR_GRADIENTS.length]}`}
                      >
                        {c.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span className="font-semibold text-slate-900">{c.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-slate-600">{c.phoneE164}</td>
                  <td className="px-5 py-3.5 text-xs text-slate-600">
                    {c.dob ? c.dob.toISOString().slice(0, 10) : "—"}
                  </td>
                  <td className="px-5 py-3.5">
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-900">
                      {c.visitCount}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    {c.optedOutAt ? (
                      <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">
                        Opted Out
                      </span>
                    ) : (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        Subscribed
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right text-xs font-medium text-slate-500">
                    {c.lastVisitAt.toLocaleDateString("en-IN")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-4 py-3 text-xs font-semibold text-slate-600">
          <span>
            Page {page} of {totalPages} ({totalCount} guests)
          </span>
          <div className="flex items-center gap-2">
            {page > 1 && (
              <Link
                href={`/dashboard/customers?${new URLSearchParams({
                  ...(query ? { q: query } : {}),
                  page: String(page - 1),
                }).toString()}`}
                className="rounded-lg border border-slate-200 px-3 py-1.5 hover:bg-slate-50"
              >
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={`/dashboard/customers?${new URLSearchParams({
                  ...(query ? { q: query } : {}),
                  page: String(page + 1),
                }).toString()}`}
                className="rounded-lg border border-slate-200 px-3 py-1.5 hover:bg-slate-50"
              >
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
