import { z } from "zod";
import { normalizeIndianPhoneE164 } from "@/lib/phone";
import { emailSchema } from "@/lib/validators/common";

export const optInSchema = z.object({
  restaurantSlug: z.string().min(2).max(80),
  tableToken: z.string().optional(),
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || emailSchema.safeParse(val).success, {
      message: "Enter a valid email address",
    })
    .transform((val) => (val ? val.toLowerCase() : undefined)),
  phone: z
    .string()
    .trim()
    .transform((val) => normalizeIndianPhoneE164(val))
    .refine((val): val is string => val !== null, {
      message: "Enter a valid 10-digit Indian mobile number",
    }),
  dob: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD format")
    .optional(),
  optedIn: z.literal(true, {
    errorMap: () => ({ message: "WhatsApp consent is required to receive offers" }),
  }),
});

export type OptInInput = z.infer<typeof optInSchema>;
