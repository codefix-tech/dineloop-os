/**
 * Normalizes Indian mobile numbers to E.164 format (+91XXXXXXXXXX).
 * Returns null if the input is not a valid 10-digit Indian mobile number.
 */
export function normalizeIndianPhoneE164(raw: string): string | null {
  const digits = raw.replace(/\D/g, "");

  let tenDigit: string;
  if (digits.length === 10) {
    tenDigit = digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    tenDigit = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    tenDigit = digits.slice(2);
  } else {
    return null;
  }

  if (!/^[6-9]\d{9}$/.test(tenDigit)) {
    return null;
  }

  return `+91${tenDigit}`;
}

/**
 * Detects obvious dummy/test Indian mobile numbers (all same digits,
 * repeating pairs like 9898989898, or 10-digit sequences like 9876543210).
 */
export function isLikelyFakeIndianPhone(rawOrE164: string): boolean {
  const digits = rawOrE164.replace(/\D/g, "");
  const ten = digits.length >= 10 ? digits.slice(-10) : digits;
  if (ten.length !== 10) return true;

  // All 10 digits identical (e.g. 9999999999) or 7+ repeated digits in a row
  if (/(\d)\1{6,}/.test(ten)) return true;

  // Repeating 2-digit pattern (e.g. 9898989898, 9090909090)
  if (/^(\d{2})\1{4}$/.test(ten)) return true;

  // Classic descending/ascending sequences
  if (ten === "9876543210" || ten === "6789012345" || ten === "7890123456" || ten === "8901234567") {
    return true;
  }

  return false;
}
