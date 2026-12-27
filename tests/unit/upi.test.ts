import { describe, expect, it } from "vitest";
import { buildUpiPaymentUri } from "@/lib/upi";
import { isValidUpiId } from "@/lib/validators/common";

describe("UPI payment helpers", () => {
  it("validates standard UPI VPAs", () => {
    expect(isValidUpiId("brewhouse@ybl")).toBe(true);
    expect(isValidUpiId("9876543210@okbizaxis")).toBe(true);
    expect(isValidUpiId("")).toBe(true);
    expect(isValidUpiId("not-a-upi-id")).toBe(false);
    expect(isValidUpiId("user@")).toBe(false);
  });

  it("builds a properly formatted NPCI upi://pay URI", () => {
    const uri = buildUpiPaymentUri({
      upiId: "BrewHouse@YBL",
      payeeName: "Brew House Cafe",
      amountPaise: 24950,
      note: "Table 4",
    });

    expect(uri).toContain("upi://pay?");
    expect(uri).toContain("pa=brewhouse%40ybl");
    expect(uri).toContain("am=249.50");
    expect(uri).toContain("cu=INR");
  });
});
