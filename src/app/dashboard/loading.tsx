export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-6xl animate-pulse space-y-6 px-6 py-8">
      <div className="space-y-2">
        <div className="h-7 w-52 rounded-xl bg-slate-200/80" />
        <div className="h-4 w-80 max-w-full rounded-lg bg-slate-200/60" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 rounded-2xl border border-slate-200/70 bg-white/80 p-5"
          >
            <div className="h-3 w-20 rounded bg-slate-200/80" />
            <div className="mt-4 h-7 w-28 rounded-lg bg-slate-200/90" />
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-48 rounded-2xl border border-slate-200/70 bg-white/80 p-5"
          />
        ))}
      </div>
    </div>
  );
}
