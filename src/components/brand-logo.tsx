import Link from "next/link";

export function BrandMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect width="64" height="64" rx="16" fill="#064E3B" />
      <path
        d="M44.5 24.5A15 15 0 1 0 47 32"
        stroke="#FFFFFF"
        strokeWidth="4.5"
        strokeLinecap="round"
      />
      <path
        d="M40.5 25.5H46.5V19.5"
        stroke="#F59E0B"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="32" r="5" fill="#FFFFFF" />
    </svg>
  );
}

export function BrandLogo({
  href = "/",
  size = "md",
  subtitle,
}: {
  href?: string | null;
  size?: "sm" | "md" | "lg";
  subtitle?: string;
}) {
  const markSize =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-10 w-10" : "h-9 w-9";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-xl" : "text-lg";

  const content = (
    <div className="inline-flex items-center gap-2.5">
      <BrandMark className={`${markSize} shrink-0 shadow-xs`} />
      <div className="leading-tight">
        <span
          className={`font-display font-extrabold tracking-tight text-slate-900 ${textSize}`}
        >
          DineLoop <span className="text-emerald-800">OS</span>
        </span>
        {subtitle && (
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center">
      {content}
    </Link>
  );
}
