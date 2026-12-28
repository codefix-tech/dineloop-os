import type { CouponType } from "@prisma/client";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";

export interface CustomMessageInput {
  customerName: string;
  restaurantName: string;
  eventType: CouponType;
  couponCode: string;
  discountLabel: string;
}

export function buildFallbackCampaignMessage(input: CustomMessageInput): string {
  const { customerName, restaurantName, eventType, couponCode, discountLabel } = input;
  if (eventType === "BIRTHDAY") {
    return `Happy Birthday ${customerName}! Celebrate at ${restaurantName} and enjoy ${discountLabel} with code ${couponCode}. Valid for a limited time!`;
  }
  if (eventType === "WINBACK") {
    return `Hi ${customerName}, we miss you at ${restaurantName}! Come back soon and enjoy ${discountLabel} using code ${couponCode}.`;
  }
  return `Welcome ${customerName}! Thanks for visiting ${restaurantName}. Enjoy ${discountLabel} on your order with code ${couponCode}.`;
}

/**
 * Generates a warm, personalized WhatsApp message forWELCOME/BIRTHDAY/WINBACK
 * events using Groq (Llama 3.3 70B). Falls back safely to a clean template if
 * GROQ_API_KEY is unset or the request fails.
 */
export async function generateCustomCampaignMessage(
  input: CustomMessageInput,
): Promise<{ message: string; mode: "groq" | "fallback" }> {
  const fallback = buildFallbackCampaignMessage(input);
  if (!env.GROQ_API_KEY) {
    return { message: fallback, mode: "fallback" };
  }

  const eventDesc =
    input.eventType === "BIRTHDAY"
      ? "the guest's birthday celebration"
      : input.eventType === "WINBACK"
        ? "welcoming back a guest who hasn't visited in 30 days"
        : "thanking a first-time guest who just scanned the table QR menu";

  const prompt = [
    `Write ONE short, warm WhatsApp message (max 2 sentences, under 260 characters) in friendly Indian English/Hinglish for ${eventDesc}.`,
    `Guest name: ${input.customerName}`,
    `Restaurant name: ${input.restaurantName}`,
    `Offer: ${input.discountLabel}`,
    `Coupon code: ${input.couponCode}`,
    "MUST include the guest name, restaurant name, offer, and exact coupon code.",
    "Do not use quotes, hashtags, or placeholders. Return only the final message text.",
  ].join("\n");

  try {
    const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${env.GROQ_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "llama-3.3-70b-versatile",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.65,
        max_tokens: 120,
      }),
    });

    if (!res.ok) {
      logger.warn({ status: res.status }, "Groq message generation failed; using fallback");
      return { message: fallback, mode: "fallback" };
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text || !text.includes(input.couponCode)) {
      return { message: fallback, mode: "fallback" };
    }

    return { message: text, mode: "groq" };
  } catch (err) {
    logger.warn({ err }, "Groq request error; using fallback message");
    return { message: fallback, mode: "fallback" };
  }
}
