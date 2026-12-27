/**
 * Builds a standard NPCI UPI deep-link URI for dynamic QR payments
 * (works with PhonePe, Google Pay, Paytm, BHIM, and all UPI apps).
 */
export function buildUpiPaymentUri(params: {
  upiId: string;
  payeeName: string;
  amountPaise: number;
  note?: string;
}): string {
  const pa = params.upiId.trim().toLowerCase();
  const pn = params.payeeName.trim().slice(0, 60);
  const am = (Math.max(0, params.amountPaise) / 100).toFixed(2);
  const tn = (params.note ?? "Restaurant Bill").trim().slice(0, 80);

  const query = new URLSearchParams({
    pa,
    pn,
    am,
    cu: "INR",
    tn,
  });

  return `upi://pay?${query.toString()}`;
}
