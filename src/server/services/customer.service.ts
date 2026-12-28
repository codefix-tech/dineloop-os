import { db } from "@/server/db";
import { logger } from "@/lib/logger";
import type { OptInInput } from "@/lib/validators/opt-in";
import { generateCouponCode } from "@/server/services/coupon.service";
import { getWhatsAppProvider } from "@/server/services/whatsapp.service";
import { generateCustomCampaignMessage } from "@/server/services/groq-message.service";
import { DEFAULT_CAMPAIGN_CONFIGS } from "@/lib/campaign-templates";

export class RestaurantNotFoundError extends Error {
  constructor(slug: string) {
    super(`Restaurant not found: ${slug}`);
    this.name = "RestaurantNotFoundError";
  }
}

export async function captureCustomerOptIn(input: OptInInput) {
  const restaurant = await db.restaurant.findFirst({
    where: { slug: input.restaurantSlug, isActive: true },
    select: { id: true, name: true, slug: true, whatsappPhoneId: true },
  });

  if (!restaurant) {
    throw new RestaurantNotFoundError(input.restaurantSlug);
  }

  let tableId: string | null = null;
  if (input.tableToken) {
    const table = await db.table.findFirst({
      where: { restaurantId: restaurant.id, qrToken: input.tableToken },
      select: { id: true },
    });
    tableId = table?.id ?? null;
  }

  const dobDate = input.dob ? new Date(`${input.dob}T00:00:00.000Z`) : undefined;

  const welcomeCfg = await db.campaignConfig.findUnique({
    where: {
      restaurantId_type: { restaurantId: restaurant.id, type: "WELCOME" },
    },
    select: { enabled: true, offerLabel: true, validDays: true },
  });
  const effectiveWelcome = welcomeCfg ?? DEFAULT_CAMPAIGN_CONFIGS.WELCOME;

  const result = await db.$transaction(async (tx) => {
    const existing = await tx.customer.findUnique({
      where: {
        restaurantId_phoneE164: {
          restaurantId: restaurant.id,
          phoneE164: input.phone,
        },
      },
      select: { id: true },
    });

    const isNewCustomer = !existing;

    const customer = await tx.customer.upsert({
      where: {
        restaurantId_phoneE164: {
          restaurantId: restaurant.id,
          phoneE164: input.phone,
        },
      },
      create: {
        restaurantId: restaurant.id,
        phoneE164: input.phone,
        name: input.name,
        dob: dobDate,
        optedIn: true,
        visitCount: 1,
        lastVisitAt: new Date(),
      },
      update: {
        name: input.name,
        ...(dobDate ? { dob: dobDate } : {}),
        optedIn: true,
        optedOutAt: null,
        visitCount: { increment: 1 },
        lastVisitAt: new Date(),
      },
    });

    await tx.visit.create({
      data: {
        restaurantId: restaurant.id,
        customerId: customer.id,
        tableId,
      },
    });

    let welcomeCoupon = await tx.coupon.findFirst({
      where: {
        restaurantId: restaurant.id,
        customerId: customer.id,
        type: "WELCOME",
      },
      select: { code: true, discountLabel: true, expiresAt: true, redeemedAt: true },
    });

    if (!welcomeCoupon) {
      const expiresAt = new Date(Date.now() + effectiveWelcome.validDays * 24 * 60 * 60 * 1000);
      welcomeCoupon = await tx.coupon.create({
        data: {
          restaurantId: restaurant.id,
          customerId: customer.id,
          code: generateCouponCode("WELCOME"),
          type: "WELCOME",
          discountLabel: effectiveWelcome.offerLabel,
          expiresAt,
        },
        select: { code: true, discountLabel: true, expiresAt: true, redeemedAt: true },
      });
    }

    return { customer, isNewCustomer, welcomeCoupon };
  });

  if (effectiveWelcome.enabled && result.isNewCustomer && result.welcomeCoupon) {
    try {
      const { message } = await generateCustomCampaignMessage({
        customerName: input.name,
        restaurantName: restaurant.name,
        eventType: "WELCOME",
        couponCode: result.welcomeCoupon.code,
        discountLabel: result.welcomeCoupon.discountLabel,
      });

      const wa = getWhatsAppProvider();
      const { providerMessageId } = await wa.sendTemplate({
        toPhoneE164: input.phone,
        templateName: "welcome_offer",
        variables: [
          input.name,
          restaurant.name,
          result.welcomeCoupon.code,
          result.welcomeCoupon.discountLabel,
        ],
        bodyText: message,
        restaurantPhoneId: restaurant.whatsappPhoneId,
      });

      await db.messageLog.create({
        data: {
          restaurantId: restaurant.id,
          customerId: result.customer.id,
          campaignType: "WELCOME",
          providerMessageId,
          status: "SENT",
        },
      });
    } catch (err) {
      logger.error(
        { err, restaurantId: restaurant.id, customerId: result.customer.id },
        "Failed to dispatch welcome WhatsApp message",
      );
    }
  }

  return {
    isNewCustomer: result.isNewCustomer,
    welcomeCoupon: {
      code: result.welcomeCoupon.code,
      discountLabel: result.welcomeCoupon.discountLabel,
      expiresAt: result.welcomeCoupon.expiresAt.toISOString(),
      redeemed: result.welcomeCoupon.redeemedAt !== null,
    },
  };
}
