import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";
import {
  optionalIndianPhoneSchema,
  optionalGstinSchema,
  optionalUpiIdSchema,
  emailSchema,
} from "@/lib/validators/common";

const settingsSchema = z.object({
  name: z.string().trim().min(2, "Restaurant name must be at least 2 characters").max(80),
  phone: optionalIndianPhoneSchema,
  address: z.string().trim().max(200).optional(),
  gstNumber: optionalGstinSchema,
  gstPercent: z.number().int().min(0).max(28).default(5),
  upiId: optionalUpiIdSchema,
  paymentQrDataUrl: z
    .string()
    .trim()
    .max(600_000, "QR image is too large. Please upload a smaller image (under 400 KB).")
    .optional()
    .refine(
      (val) => !val || /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
      { message: "QR image must be a valid PNG, JPEG, or WebP image." },
    ),
  timezone: z.string().trim().min(3).max(60),
  whatsappPhoneId: z.string().trim().max(80).optional(),
  googleReviewUrl: z
    .string()
    .trim()
    .max(300)
    .optional()
    .refine(
      (val) => !val || /^https?:\/\/.+/i.test(val),
      { message: "Google Review link must start with https:// or http://" },
    ),
  logoDataUrl: z
    .string()
    .trim()
    .max(600_000, "Logo image is too large. Please upload an image under 400 KB.")
    .optional()
    .refine(
      (val) => !val || /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(val),
      { message: "Logo must be a valid PNG, JPEG, or WebP image." },
    ),
  contactEmail: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || emailSchema.safeParse(val).success, {
      message: "Enter a valid contact email address",
    }),
  printerName: z.string().trim().max(80).optional(),
  billPaperWidth: z.enum(["80mm", "58mm"]).default("80mm"),
  billFooterText: z.string().trim().max(160).optional(),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireApiSession(["OWNER", "MANAGER"]);
  if (!auth.ok) return auth.response;
  const session = auth.session;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    const firstErr = parsed.error.issues[0]?.message ?? "Invalid settings";
    return NextResponse.json({ error: firstErr }, { status: 400 });
  }

  await db.restaurant.update({
    where: { id: session.restaurantId },
    data: {
      name: parsed.data.name,
      phone: parsed.data.phone || null,
      address: parsed.data.address || null,
      gstNumber: parsed.data.gstNumber || null,
      gstPercent: parsed.data.gstPercent,
      upiId: parsed.data.upiId || null,
      paymentQrDataUrl: parsed.data.paymentQrDataUrl || null,
      timezone: parsed.data.timezone,
      whatsappPhoneId: parsed.data.whatsappPhoneId || null,
      googleReviewUrl: parsed.data.googleReviewUrl || null,
      logoDataUrl: parsed.data.logoDataUrl || null,
      contactEmail: parsed.data.contactEmail ? parsed.data.contactEmail.toLowerCase() : null,
      printerName: parsed.data.printerName || null,
      billPaperWidth: parsed.data.billPaperWidth,
      billFooterText: parsed.data.billFooterText || null,
    },
  });

  return NextResponse.json({ ok: true });
}
