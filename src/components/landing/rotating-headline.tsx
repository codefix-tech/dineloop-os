"use client";

import { useEffect, useState } from "react";
import { Coffee, UtensilsCrossed, Store, Flame, TrendingUp } from "lucide-react";

const PHRASES = [
  {
    text: "Cafés & Bakeries",
    icon: Coffee,
    gradient: "from-orange-500 to-amber-500",
    ring: "border-orange-200/80 shadow-orange-500/10",
  },
  {
    text: "Fine Dine",
    icon: UtensilsCrossed,
    gradient: "from-indigo-600 to-violet-600",
    ring: "border-indigo-200/80 shadow-indigo-500/10",
  },
  {
    text: "QSR & Takeaways",
    icon: Store,
    gradient: "from-emerald-500 to-teal-500",
    ring: "border-emerald-200/80 shadow-emerald-500/10",
  },
  {
    text: "Cloud Kitchens",
    icon: Flame,
    gradient: "from-rose-500 to-orange-500",
    ring: "border-rose-200/80 shadow-rose-500/10",
  },
  {
    text: "Repeat Growth",
    icon: TrendingUp,
    gradient: "from-indigo-600 to-orange-500",
    ring: "border-violet-200/80 shadow-indigo-500/15",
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
    <span className="inline-flex h-[48px] max-w-full items-center sm:h-[60px]">
      <span
        className={`inline-flex max-w-full items-center gap-2 whitespace-nowrap rounded-2xl border bg-white/92 px-3 py-1.5 shadow-md transition-all duration-200 ease-out sm:gap-2.5 sm:px-4 sm:py-2 ${current.ring} ${
          visible ? "scale-100 opacity-100" : "scale-[0.97] opacity-0"
        }`}
      >
        <span
          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white shadow-xs sm:h-8 sm:w-8 ${current.gradient}`}
        >
          <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
        </span>
        <span
          className={`truncate bg-gradient-to-r bg-clip-text text-lg font-extrabold tracking-tight text-transparent sm:text-2xl lg:text-3xl ${current.gradient}`}
        >
          {current.text}
        </span>
      </span>
    </span>
  );
}
