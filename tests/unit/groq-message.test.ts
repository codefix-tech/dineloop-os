import { describe, expect, it } from "vitest";
import { buildFallbackCampaignMessage } from "@/server/services/groq-message.service";

describe("Groq campaign message helpers", () => {
  it("formats personalized birthday fallback message with coupon code", () => {
    const msg = buildFallbackCampaignMessage({
      customerName: "Aarav",
      restaurantName: "Brew House Cafe",
      eventType: "BIRTHDAY",
      couponCode: "BDAY-1234",
      discountLabel: "20% OFF",
    });

    expect(msg).toContain("Aarav");
    expect(msg).toContain("Brew House Cafe");
    expect(msg).toContain("BDAY-1234");
    expect(msg).toContain("20% OFF");
  });

  it("formats personalized welcome fallback message", () => {
    const msg = buildFallbackCampaignMessage({
      customerName: "Riya",
      restaurantName: "Brew House Cafe",
      eventType: "WELCOME",
      couponCode: "WEL-9999",
      discountLabel: "10% OFF",
    });

    expect(msg).toContain("Welcome Riya");
    expect(msg).toContain("WEL-9999");
  });
});
