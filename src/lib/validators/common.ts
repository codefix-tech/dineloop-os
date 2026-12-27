import { z } from "zod";
import { normalizeIndianPhoneE164 } from "@/lib/phone";

/**
 * Standard Indian 15-character GSTIN format (e.g. 22AAAAA0000A1Z5).
 */
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

/**
 * Standard UPI VPA format (e.g. brewhouse@ybl, 9876543210@okbizaxis).
 */
export const UPI_ID_REGEX = /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z]{2,64}$/;

/**
 * Strict email validation with lowercase normalization.
 */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Enter a valid email address (e.g. owner@restaurant.in)");

/**
 * Optional Indian mobile number: empty string allowed, otherwise must be valid 10-digit Indian mobile (6–9 prefix).
 */
export const optionalIndianPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val) => {
    if (!val) return undefined;
    return val;
  })
  .refine(
    (val) => {
      if (!val) return true;
      return normalizeIndianPhoneE164(val) !== null;
    },
    { message: "Enter a valid 10-digit Indian mobile number (starts with 6–9)" },
  )
  .transform((val) => (val ? normalizeIndianPhoneE164(val) ?? undefined : undefined));

/**
 * Optional GSTIN validator: empty string allowed, otherwise must match 15-char Indian GSTIN format.
 */
export const optionalGstinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .optional()
  .transform((val) => (val ? val : undefined))
  .refine((val) => !val || GSTIN_REGEX.test(val), {
    message: "Enter a valid 15-character GSTIN (e.g. 22AAAAA0000A1Z5)",
  });

/**
 * Optional UPI ID (VPA) validator: empty string allowed, otherwise must match handle@bank format.
 */
export const optionalUpiIdSchema = z
  .string()
  .trim()
  .toLowerCase()
  .optional()
  .transform((val) => (val ? val : undefined))
  .refine((val) => !val || UPI_ID_REGEX.test(val), {
    message: "Enter a valid UPI ID (e.g. brewhouse@ybl or merchant@okbizaxis)",
  });

export function isValidEmail(value: string): boolean {
  return emailSchema.safeParse(value).success;
}

export function isValidGstin(value: string): boolean {
  const trimmed = value.trim().toUpperCase();
  return !trimmed || GSTIN_REGEX.test(trimmed);
}

export function isValidUpiId(value: string): boolean {
  const trimmed = value.trim().toLowerCase();
  return !trimmed || UPI_ID_REGEX.test(trimmed);
}
