"use client";

import { useEffect, useRef } from "react";

/**
 * Lightweight ambient background with GPU-cheap radial gradients
 * (no expensive blur-3xl filters or continuous maskImage repaints).
 * Cursor spotlight runs only on fine-pointer desktop devices and stops when idle.
 */
export function CursorGlowBg() {
  const glowRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const hasFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (prefersReduced || !hasFinePointer) return;

    const target = { x: window.innerWidth * 0.35, y: window.innerHeight * 0.3 };
    const current = { x: target.x, y: target.y };
    let rafId: number | null = null;

    function tick() {
      const dx = target.x - current.x;
      const dy = target.y - current.y;
      current.x += dx * 0.16;
      current.y += dy * 0.16;

      if (glowRef.current) {
        glowRef.current.style.transform = `translate3d(${current.x - 240}px, ${current.y - 240}px, 0)`;
      }

      if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    }

    function handleMove(e: PointerEvent) {
      target.x = e.clientX;
      target.y = e.clientY;
      if (glowRef.current) glowRef.current.style.opacity = "1";
      if (rafId === null) {
        rafId = window.requestAnimationFrame(tick);
      }
    }

    function handleLeave() {
      if (glowRef.current) glowRef.current.style.opacity = "0";
    }

    window.addEventListener("pointermove", handleMove, { passive: true });
    window.addEventListener("pointerleave", handleLeave, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerleave", handleLeave);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
      style={{
        backgroundImage: [
          "radial-gradient(620px circle at 10% 8%, rgba(6, 78, 59, 0.08), transparent 65%)",
          "radial-gradient(640px circle at 92% 28%, rgba(217, 119, 6, 0.06), transparent 65%)",
          "radial-gradient(560px circle at 38% 92%, rgba(6, 95, 70, 0.06), transparent 65%)",
          "radial-gradient(rgba(15, 23, 42, 0.06) 1px, transparent 1px)",
        ].join(", "),
        backgroundSize: "100% 100%, 100% 100%, 100% 100%, 28px 28px",
      }}
    >
      {/* Desktop-only pure radial-gradient cursor spotlight (zero filter blur cost) */}
      <div
        ref={glowRef}
        className="hidden h-[480px] w-[480px] rounded-full opacity-0 transition-opacity duration-300 will-change-transform md:block"
        style={{
          background:
            "radial-gradient(circle, rgba(6,78,59,0.09) 0%, rgba(217,119,6,0.05) 42%, transparent 72%)",
        }}
      />
    </div>
  );
}
