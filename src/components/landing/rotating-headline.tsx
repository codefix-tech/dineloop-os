"use client";

import { useEffect, useState } from "react";
import { Coffee, UtensilsCrossed, Store, Flame, TrendingUp } from "lucide-react";

const PHRASES = [
  {
    text: "Cafés & Bakeries",
    icon: Coffee,
    gradient: "from-amber-600 to-amber-500",
    ring: "border-amber-200/80 shadow-amber-600/10",
  },
  {
    text: "Fine Dine",
    icon: UtensilsCrossed,
    gradient: "from-emerald-900 to-emerald-800",
    ring: "border-emerald-200/80 shadow-emerald-900/10",
  },
  {
    text: "QSR & Takeaway",
    icon: Store,
    gradient: "from-emerald-800 to-emerald-700",
    ring: "border-emerald-200/80 shadow-emerald-800/10",
  },
  {
    text: "Cloud Kitchens",
    icon: Flame,
    gradient: "from-slate-800 to-slate-700",
    ring: "border-slate-200/80 shadow-slate-900/10",
  },
  {
    text: "Repeat Growth",
    icon: TrendingUp,
    gradient: "from-emerald-900 to-amber-600",
    ring: "border-emerald-200/80 shadow-emerald-900/10",
  },
];

export function RotatingHeadline() {
  const [index, setIndex] = useState(4);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setVisible(false);
      setTimeout(() => {
        setIndex((prev) => (prev + 1) % PHRASES.length);
        setVisible(true);
      }, 200);
    }, 2800);
    return () => clearInterval(interval);
  }, []);

  const current = PHRASES[index]!;
  const Icon = current.icon;

  return (
    <span className="inline-flex h-[42px] w-[195px] min-w-0 shrink items-center sm:h-[52px] sm:w-[260px] lg:w-[285px]">
      <span
        className={`inline-flex h-full w-full items-center gap-1.5 whitespace-nowrap rounded-2xl border bg-white/92 px-2.5 py-1 shadow-md transition-opacity duration-200 ease-out sm:gap-2.5 sm:px-3.5 sm:py-2 ${current.ring} ${
          visible ? "opacity-100" : "opacity-0"
        }`}
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-xs sm:h-7 sm:w-7 ${current.gradient}`}
        >
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </span>
        <span
          className={`truncate bg-gradient-to-r bg-clip-text text-sm font-extrabold tracking-tight text-transparent sm:text-lg lg:text-xl ${current.gradient}`}
        >
          {current.text}
        </span>
      </span>
    </span>
  );
}
