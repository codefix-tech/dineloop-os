import { db } from "@/server/db";
import { logger } from "@/lib/logger";
import type { OptInInput } from "@/lib/validators/opt-in";
import { generateCouponCode } from "@/server/services/coupon.service";
import {
  formatWhatsAppError,
  getMetaTemplateName,
  getWhatsAppProvider,
  isDefinitiveClientRejection,
} from "@/server/services/whatsapp.service";
import { generateCustomCampaignMessage } from "@/server/services/groq-message.service";
import { sendBrandedCampaignEmail } from "@/server/services/email.service";
import { DEFAULT_CAMPAIGN_CONFIGS } from "@/lib/campaign-templates";

export class RestaurantNotFoundError extends Error {
  constructor(slug: string) {
    super(`Restaurant not found: ${slug}`);
    this.name = "RestaurantNotFoundError";
  }
}

const STALE_QUEUED_MS = 5 * 60 * 1000;

export async function captureCustomerOptIn(input: OptInInput) {
  const restaurant = await db.restaurant.findFirst({
    where: { slug: input.restaurantSlug, isActive: true },
    select: {
      id: true,
      name: true,
      slug: true,
      whatsappPhoneId: true,
      logoDataUrl: true,
      contactEmail: true,
    },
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
  const guestName = input.name.trim() || "Guest";

  const welcomeCfg = await db.campaignConfig.findUnique({
    where: {
      restaurantId_type: { restaurantId: restaurant.id, type: "WELCOME" },
    },
    select: { enabled: true, offerLabel: true, validDays: true, messageTemplate: true },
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
        name: guestName,
        email: input.email ?? null,
        dob: dobDate,
        optedIn: true,
        visitCount: 1,
        lastVisitAt: new Date(),
      },
      update: {
        name: guestName,
        ...(input.email ? { email: input.email } : {}),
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
      select: { id: true, code: true, discountLabel: true, expiresAt: true, redeemedAt: true },
    });

    let createdWelcomeCoupon = false;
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
        select: { id: true, code: true, discountLabel: true, expiresAt: true, redeemedAt: true },
      });
      createdWelcomeCoupon = true;
    }

    return { customer, isNewCustomer, welcomeCoupon, createdWelcomeCoupon };
  });

  // Send WELCOME if campaign is enabled and the guest hasn't already received/queued a WELCOME message.
  let welcomeMessageStatus: "SENT" | "FAILED" | "SKIPPED" = "SKIPPED";
  if (effectiveWelcome.enabled && result.welcomeCoupon && !result.welcomeCoupon.redeemedAt) {
    const staleQueuedCutoff = new Date(Date.now() - STALE_QUEUED_MS);
    const alreadyDispatched = await db.messageLog.findFirst({
      where: {
        restaurantId: restaurant.id,
        customerId: result.customer.id,
        campaignType: "WELCOME",
        OR: [
          { status: { in: ["SENT", "DELIVERED", "READ"] } },
          { status: "QUEUED", sentAt: { gte: staleQueuedCutoff } },
        ],
      },
      select: { id: true },
    });

    if (!alreadyDispatched && (result.isNewCustomer || result.createdWelcomeCoupon)) {
      const log = await db.messageLog.create({
        data: {
          restaurantId: restaurant.id,
          customerId: result.customer.id,
          campaignType: "WELCOME",
          status: "QUEUED",
        },
        select: { id: true },
      });

      try {
        const { message } = await generateCustomCampaignMessage({
          customerName: guestName,
          restaurantName: restaurant.name,
          eventType: "WELCOME",
          couponCode: result.welcomeCoupon.code,
          discountLabel: result.welcomeCoupon.discountLabel,
          validDays: effectiveWelcome.validDays,
          customTemplate: effectiveWelcome.messageTemplate,
        });

        if (result.customer.email) {
          void sendBrandedCampaignEmail({
            restaurantName: restaurant.name,
            restaurantLogoDataUrl: restaurant.logoDataUrl,
            replyToEmail: restaurant.contactEmail,
            toEmail: result.customer.email,
            subject: `Your Welcome Offer from ${restaurant.name} (${result.welcomeCoupon.discountLabel})`,
            message,
            couponCode: result.welcomeCoupon.code,
            discountLabel: result.welcomeCoupon.discountLabel,
          });
        }

        const wa = getWhatsAppProvider();
        const { providerMessageId } = await wa.sendTemplate({
          toPhoneE164: input.phone,
          templateName: getMetaTemplateName("WELCOME"),
          variables: [
            guestName,
            restaurant.name,
            result.welcomeCoupon.code,
            result.welcomeCoupon.discountLabel,
          ],
          bodyText: message,
          restaurantPhoneId: restaurant.whatsappPhoneId,
        });

        await db.messageLog.update({
          where: { id: log.id },
          data: {
            providerMessageId,
            status: "SENT",
            errorCode: null,
          },
        });
        welcomeMessageStatus = "SENT";
      } catch (err) {
        const errorCode = formatWhatsAppError(err);
        logger.error(
          { err, errorCode, restaurantId: restaurant.id, customerId: result.customer.id },
          "Failed to dispatch welcome WhatsApp message",
        );
        await db.messageLog.update({
          where: { id: log.id },
          data: {
            status: "FAILED",
            errorCode,
          },
        });
        if (isDefinitiveClientRejection(err) && result.createdWelcomeCoupon) {
          await db.coupon.delete({ where: { id: result.welcomeCoupon.id } }).catch(() => {});
        }
        welcomeMessageStatus = "FAILED";
      }
    }
  }

  return {
    isNewCustomer: result.isNewCustomer,
    welcomeMessageStatus,
    welcomeCoupon: {
      code: result.welcomeCoupon.code,
      discountLabel: result.welcomeCoupon.discountLabel,
      expiresAt: result.welcomeCoupon.expiresAt.toISOString(),
      redeemed: Boolean(result.welcomeCoupon.redeemedAt),
    },
  };
}
