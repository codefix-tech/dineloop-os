import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import { verifyRazorpayPaymentSignature } from "@/lib/razorpay";

describe("Razorpay signature verification", () => {
  it("accepts a valid HMAC-SHA256 signature", () => {
    const secret = "test_secret_12345";
    const orderId = "order_ABC123";
    const paymentId = "pay_XYZ789";
    const signature = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`)
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature({
        orderId,
        paymentId,
        signature,
        secret,
      }),
    ).toBe(true);
  });

  it("rejects mismatched or missing signatures", () => {
    const secret = "test_secret_12345";
    const badSig = "a".repeat(64);
    expect(
      verifyRazorpayPaymentSignature({
        orderId: "order_ABC123",
        paymentId: "pay_XYZ789",
        signature: badSig,
        secret,
      }),
    ).toBe(false);

    expect(
      verifyRazorpayPaymentSignature({
        orderId: "order_ABC123",
        paymentId: "pay_XYZ789",
        signature: "",
        secret,
      }),
    ).toBe(false);
  });
});
