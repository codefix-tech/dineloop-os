import { describe, expect, it } from "vitest";
import { canAccessModule, isHrefUnlocked, PLANS_BY_ID } from "@/lib/plans";

describe("Subscription plan access", () => {
  it("gives RETENTION plan access to CRM, campaigns, redeem, tables, menu, and KDS", () => {
    expect(canAccessModule("RETENTION", "CRM")).toBe(true);
    expect(canAccessModule("RETENTION", "CAMPAIGNS")).toBe(true);
    expect(canAccessModule("RETENTION", "REDEEM")).toBe(true);
    expect(canAccessModule("RETENTION", "TABLES")).toBe(true);
    expect(canAccessModule("RETENTION", "MENU")).toBe(true);
    expect(canAccessModule("RETENTION", "KDS")).toBe(true);
    expect(isHrefUnlocked("RETENTION", "/dashboard/menu")).toBe(true);
    expect(isHrefUnlocked("RETENTION", "/dashboard/orders")).toBe(true);
    expect(canAccessModule("RETENTION", "POS")).toBe(false);
    expect(canAccessModule("RETENTION", "CASH")).toBe(false);
    expect(canAccessModule("RETENTION", "REPORTS")).toBe(false);
  });

  it("unlocks full dashboard routes for FULL_POS and CUSTOM plans", () => {
    expect(isHrefUnlocked("FULL_POS", "/dashboard/pos")).toBe(true);
    expect(isHrefUnlocked("FULL_POS", "/dashboard/orders")).toBe(true);
    expect(isHrefUnlocked("FULL_POS", "/dashboard/cash")).toBe(true);
    expect(isHrefUnlocked("CUSTOM", "/dashboard/reports")).toBe(true);
  });

  it("has expected INR pricing tiers", () => {
    expect(PLANS_BY_ID.RETENTION.monthlyPriceInr).toBe(1);
    expect(PLANS_BY_ID.FULL_POS.monthlyPriceInr).toBeNull();
    expect(PLANS_BY_ID.FULL_POS.priceLabel).toBe("Coming Soon");
    expect(PLANS_BY_ID.CUSTOM.monthlyPriceInr).toBeNull();
  });
});
