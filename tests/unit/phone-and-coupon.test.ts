import { describe, expect, it } from "vitest";
import { isLikelyFakeIndianPhone, normalizeIndianPhoneE164 } from "@/lib/phone";
import { optInSchema } from "@/lib/validators/opt-in";
import { generateCouponCode } from "@/server/services/coupon.service";
import {
  readClaimedWelcomeMap,
  writeClaimedWelcomeCookie,
} from "@/server/services/optin-guard";

describe("normalizeIndianPhoneE164", () => {
  it("normalizes 10-digit, 0-prefixed, and +91-prefixed numbers", () => {
    expect(normalizeIndianPhoneE164("9876543210")).toBe("+919876543210");
    expect(normalizeIndianPhoneE164("09876543210")).toBe("+919876543210");
    expect(normalizeIndianPhoneE164("+91 98765-43210")).toBe("+919876543210");
  });

  it("rejects invalid Indian mobile numbers", () => {
    expect(normalizeIndianPhoneE164("1234567890")).toBeNull();
    expect(normalizeIndianPhoneE164("98765")).toBeNull();
  });
});

describe("optInSchema", () => {
  it("validates and transforms a valid opt-in payload", () => {
    const parsed = optInSchema.safeParse({
      restaurantSlug: "brew-house-cafe",
      name: "Aarav",
      phone: "9876543210",
      dob: "1999-05-14",
      optedIn: true,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.phone).toBe("+919876543210");
    }
  });
});

describe("generateCouponCode", () => {
  it("generates prefixed 6-char codes", () => {
    const code = generateCouponCode("BIRTHDAY");
    expect(code).toMatch(/^BDAY-[A-Z2-9]{6}$/);
  });
});

describe("isLikelyFakeIndianPhone", () => {
  it("flags repeated, patterned, and sequential dummy numbers", () => {
    expect(isLikelyFakeIndianPhone("+919999999999")).toBe(true);
    expect(isLikelyFakeIndianPhone("9898989898")).toBe(true);
    expect(isLikelyFakeIndianPhone("9876543210")).toBe(true);
    expect(isLikelyFakeIndianPhone("6789012345")).toBe(true);
  });

  it("allows genuine Indian mobile numbers", () => {
    expect(isLikelyFakeIndianPhone("+919811223344")).toBe(false);
    expect(isLikelyFakeIndianPhone("9876512345")).toBe(false);
  });
});

describe("optin-guard signed cookie", () => {
  it("stores and verifies per-restaurant claimed coupon codes", () => {
    const c1 = writeClaimedWelcomeCookie(undefined, "cafe", "WLCM-ABC234");
    const c2 = writeClaimedWelcomeCookie(c1, "bistro", "WLCM-XYZ789");
    expect(readClaimedWelcomeMap(c2)).toEqual({
      cafe: "WLCM-ABC234",
      bistro: "WLCM-XYZ789",
    });
    expect(readClaimedWelcomeMap(`${c2}tampered`)).toEqual({});
  });
});
