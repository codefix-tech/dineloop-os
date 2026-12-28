"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bike,
  MapPin,
  Navigation,
  Phone,
  CheckCircle2,
  Radio,
  Square,
  ExternalLink,
} from "lucide-react";

export interface RiderOrderInfo {
  id: string;
  invoiceNumber: string | null;
  status: string;
  guestName: string;
  customerPhone: string | null;
  deliveryAddress: string | null;
  restaurantName: string;
  deliveryBoyName: string | null;
  riderLat: number | null;
  riderLng: number | null;
}

export function RiderGpsClient({ order }: { order: RiderOrderInfo }) {
  const [status, setStatus] = useState(order.status);
  const [sharing, setSharing] = useState(false);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(
    order.riderLat !== null && order.riderLng !== null
      ? { lat: order.riderLat, lng: order.riderLng }
      : null,
  );
  const [lastSentAt, setLastSentAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const watchIdRef = useRef<number | null>(null);
  const lastPostMsRef = useRef<number>(0);

  async function postLocation(
    lat: number,
    lng: number,
    nextStatus?: "OUT_FOR_DELIVERY" | "DELIVERED",
  ) {
    try {
      const res = await fetch(`/api/public/track/${encodeURIComponent(order.id)}/location`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lat, lng, ...(nextStatus ? { status: nextStatus } : {}) }),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          location: { status: string; riderLocationUpdatedAt: string | null };
        };
        setStatus(data.location.status);
        setLastSentAt(
          new Date().toLocaleTimeString("en-IN", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          }),
        );
        setError(null);
      } else {
        const data = (await res.json()) as { error?: string };
        setError(data.error ?? "Failed to update location");
      }
    } catch {
      setError("Network error while sending GPS location");
    }
  }

  function startSharing() {
    setError(null);
    if (!("geolocation" in navigator)) {
      setError("GPS is not supported on this browser/device.");
      return;
    }

    setSharing(true);
    let sentInitialStatus = false;

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const lat = Number(pos.coords.latitude.toFixed(6));
        const lng = Number(pos.coords.longitude.toFixed(6));
        setCoords({ lat, lng });

        const now = Date.now();
        if (!sentInitialStatus || now - lastPostMsRef.current >= 4000) {
          lastPostMsRef.current = now;
          const forceStatus = !sentInitialStatus ? "OUT_FOR_DELIVERY" : undefined;
          sentInitialStatus = true;
          void postLocation(lat, lng, forceStatus);
        }
      },
      (geoErr) => {
        setError(
          geoErr.code === 1
            ? "Location permission denied. Please allow GPS access in browser settings."
            : "Could not get GPS signal. Make sure Location/GPS is turned ON.",
        );
        setSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 15000 },
    );
  }

  function stopSharing() {
    if (watchIdRef.current !== null && "geolocation" in navigator) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setSharing(false);
  }

  async function markDelivered() {
    stopSharing();
    const lat = coords?.lat ?? 0;
    const lng = coords?.lng ?? 0;
    await postLocation(lat, lng, "DELIVERED");
  }

  useEffect(() => {
    return () => {
      if (watchIdRef.current !== null && "geolocation" in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  const googleMapsNavUrl = order.deliveryAddress
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(order.deliveryAddress)}`
    : null;

  const osmEmbedUrl = coords
    ? `https://www.openstreetmap.org/export/embed.html?bbox=${coords.lng - 0.008},${coords.lat - 0.006},${coords.lng + 0.008},${coords.lat + 0.006}&layer=mapnik&marker=${coords.lat},${coords.lng}`
    : null;

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-white">
      <div className="mx-auto max-w-md space-y-4">
        <header className="flex items-center justify-between rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-800 text-white">
              <Bike className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                Rider GPS App • {order.restaurantName}
              </p>
              <h1 className="text-base font-extrabold">
                {order.invoiceNumber ?? "Home Delivery"}
              </h1>
            </div>
          </div>
          <span
            className={`rounded-full px-2.5 py-1 text-[10px] font-bold uppercase ${
              status === "DELIVERED"
                ? "bg-emerald-500/20 text-emerald-300"
                : sharing
                  ? "bg-emerald-500/20 text-emerald-300"
                  : "bg-white/10 text-slate-300"
            }`}
          >
            {status.replaceAll("_", " ")}
          </span>
        </header>

        {/* Customer Info */}
        <section className="space-y-3 rounded-2xl border border-white/10 bg-white/5 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] uppercase tracking-wider text-slate-400">Customer</p>
              <p className="text-sm font-bold text-white">{order.guestName}</p>
            </div>
            {order.customerPhone && (
              <a
                href={`tel:${order.customerPhone}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white"
              >
                <Phone className="h-3.5 w-3.5" />
                Call
              </a>
            )}
          </div>

          {order.deliveryAddress && (
            <div className="flex items-start gap-2 border-t border-white/10 pt-3 text-xs text-slate-200">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <p>{order.deliveryAddress}</p>
            </div>
          )}

          {googleMapsNavUrl && (
            <a
              href={googleMapsNavUrl}
              target="_blank"
              rel="noreferrer"
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-500/15 py-2.5 text-xs font-bold text-emerald-200"
            >
              <Navigation className="h-4 w-4" />
              Navigate in Google Maps
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </section>

        {/* Live GPS Map Preview */}
        {osmEmbedUrl && (
          <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900">
            <iframe
              title="Rider GPS location map"
              src={osmEmbedUrl}
              className="h-56 w-full border-0"
              loading="lazy"
            />
            <div className="flex items-center justify-between px-3 py-2 text-[11px] text-slate-300">
              <span>
                {coords?.lat.toFixed(5)}, {coords?.lng.toFixed(5)}
              </span>
              <span>{lastSentAt ? `Sent at ${lastSentAt}` : "Last known"}</span>
            </div>
          </section>
        )}

        {error && (
          <p className="rounded-xl border border-rose-500/30 bg-rose-500/15 px-3 py-2.5 text-xs font-medium text-rose-200">
            {error}
          </p>
        )}

        {/* Controls */}
        {status !== "DELIVERED" ? (
          <div className="space-y-2.5">
            {!sharing ? (
              <button
                type="button"
                onClick={startSharing}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-800 py-4 text-sm font-extrabold text-white shadow-lg shadow-emerald-800/30"
              >
                <Radio className="h-5 w-5" />
                Start Live GPS Tracking
              </button>
            ) : (
              <button
                type="button"
                onClick={stopSharing}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-amber-500 py-4 text-sm font-extrabold text-slate-950"
              >
                <Square className="h-4 w-4 fill-current" />
                Live GPS ON — Tap to Pause
              </button>
            )}

            <button
              type="button"
              onClick={() => void markDelivered()}
              className="flex w-full items-center justify-center gap-2 rounded-2xl bg-emerald-600 py-3.5 text-sm font-bold text-white"
            >
              <CheckCircle2 className="h-5 w-5" />
              Mark Order Delivered
            </button>

            <p className="text-center text-[11px] text-slate-400">
              Keep this page open while riding so the customer sees live updates on their map.
            </p>
          </div>
        ) : (
          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/15 p-5 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-400" />
            <p className="mt-2 text-base font-extrabold text-emerald-200">
              Order Marked Delivered!
            </p>
            <p className="mt-1 text-xs text-emerald-100/80">
              Live GPS sharing has stopped automatically.
            </p>
          </div>
        )}
      </div>
    </main>
  );
}
