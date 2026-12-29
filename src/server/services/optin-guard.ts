import crypto from "node:crypto";
import { env } from "@/lib/env";

export const OPTIN_LOCK_COOKIE = "dineloop_wlcm";

type ClaimMap = Record<string, string>;

function signPayload(encoded: string): string {
  return crypto
    .createHmac("sha256", env.AUTH_SECRET)
    .update(`wlcm:${encoded}`)
    .digest("base64url");
}

/**
 * Decodes and verifies the signed per-restaurant welcome-coupon cookie.
 */
export function readClaimedWelcomeMap(cookieValue?: string): ClaimMap {
  if (!cookieValue) return {};
  const [encoded, sig] = cookieValue.split(".");
  if (!encoded || !sig) return {};

  const expected = signPayload(encoded);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return {};
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const clean: ClaimMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof k === "string" && typeof v === "string" && k.length <= 80 && v.length <= 32) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

/**
 * Records a restaurantSlug -> couponCode entry into a signed cookie value (capped to 10 restaurants).
 */
export function writeClaimedWelcomeCookie(
  existingValue: string | undefined,
  restaurantSlug: string,
  couponCode: string,
): string {
  const map = readClaimedWelcomeMap(existingValue);
  map[restaurantSlug] = couponCode;

  const entries = Object.entries(map).slice(-10);
  const trimmed = Object.fromEntries(entries);
  const encoded = Buffer.from(JSON.stringify(trimmed), "utf8").toString("base64url");
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}
