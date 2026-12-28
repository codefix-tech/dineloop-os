import type { CouponType } from "@prisma/client";
import { db } from "@/server/db";
import { logger } from "@/lib/logger";
import { getMonthDayInTimezone } from "@/lib/cron-auth";
import { generateCouponCode } from "@/server/services/coupon.service";
import { getWhatsAppProvider } from "@/server/services/whatsapp.service";
import { generateCustomCampaignMessage } from "@/server/services/groq-message.service";
import { DEFAULT_CAMPAIGN_CONFIGS } from "@/lib/campaign-templates";

export interface SweepSummary {
  processed: number;
  sent: number;
  skipped: number;
  failed: number;
}

async function dispatchCampaignOffer(params: {
  restaurantId: string;
  restaurantName: string;
  restaurantPhoneId: string | null;
  customerId: string;
  customerName: string;
  phoneE164: string;
  type: CouponType;
  discountLabel: string;
  validDays: number;
  templateName: string;
}): Promise<boolean> {
  const expiresAt = new Date(Date.now() + params.validDays * 24 * 60 * 60 * 1000);
  const code = generateCouponCode(params.type);

  const coupon = await db.coupon.create({
    data: {
      restaurantId: params.restaurantId,
      customerId: params.customerId,
      code,
      type: params.type,
      discountLabel: params.discountLabel,
      expiresAt,
    },
  });

  try {
    const { message } = await generateCustomCampaignMessage({
      customerName: params.customerName,
      restaurantName: params.restaurantName,
      eventType: params.type,
      couponCode: coupon.code,
      discountLabel: params.discountLabel,
    });

    const wa = getWhatsAppProvider();
    const { providerMessageId } = await wa.sendTemplate({
      toPhoneE164: params.phoneE164,
      templateName: params.templateName,
      variables: [params.customerName, params.restaurantName, coupon.code, params.discountLabel],
      bodyText: message,
      restaurantPhoneId: params.restaurantPhoneId,
    });

    await db.messageLog.create({
      data: {
        restaurantId: params.restaurantId,
        customerId: params.customerId,
        campaignType: params.type,
        providerMessageId,
        status: "SENT",
      },
    });
    return true;
  } catch (err) {
    logger.error(
      { err, restaurantId: params.restaurantId, customerId: params.customerId, type: params.type },
      "Campaign WhatsApp dispatch failed",
    );
    await db.messageLog.create({
      data: {
        restaurantId: params.restaurantId,
        customerId: params.customerId,
        campaignType: params.type,
        status: "FAILED",
        errorCode: err instanceof Error ? err.message.slice(0, 120) : "UNKNOWN",
      },
    });
    return false;
  }
}

export async function runBirthdaySweep(now = new Date()): Promise<SweepSummary> {
  const summary: SweepSummary = { processed: 0, sent: 0, skipped: 0, failed: 0 };
  const restaurants = await db.restaurant.findMany({
    where: { isActive: true },
    select: { id: true, name: true, timezone: true, whatsappPhoneId: true },
  });

  const dedupCutoff = new Date(now.getTime() - 300 * 24 * 60 * 60 * 1000);

  for (const restaurant of restaurants) {
    const bdayCfg = await db.campaignConfig.findUnique({
      where: { restaurantId_type: { restaurantId: restaurant.id, type: "BIRTHDAY" } },
      select: { enabled: true, offerLabel: true, validDays: true },
    });
    const effectiveCfg = bdayCfg ?? DEFAULT_CAMPAIGN_CONFIGS.BIRTHDAY;
    if (!effectiveCfg.enabled) continue;

    const { month, day } = getMonthDayInTimezone(now, restaurant.timezone);

    const candidates = await db.customer.findMany({
      where: {
        restaurantId: restaurant.id,
        optedIn: true,
        optedOutAt: null,
        dob: { not: null },
      },
      select: { id: true, name: true, phoneE164: true, dob: true },
    });

    for (const customer of candidates) {
      if (!customer.dob) continue;
      const dobMonth = customer.dob.getUTCMonth() + 1;
      const dobDay = customer.dob.getUTCDate();
      if (dobMonth !== month || dobDay !== day) continue;

      summary.processed += 1;

      const alreadySent = await db.messageLog.findFirst({
        where: {
          restaurantId: restaurant.id,
          customerId: customer.id,
          campaignType: "BIRTHDAY",
          sentAt: { gte: dedupCutoff },
          status: { in: ["SENT", "DELIVERED", "READ"] },
        },
        select: { id: true },
      });

      if (alreadySent) {
        summary.skipped += 1;
        continue;
      }

      const ok = await dispatchCampaignOffer({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        restaurantPhoneId: restaurant.whatsappPhoneId,
        customerId: customer.id,
        customerName: customer.name,
        phoneE164: customer.phoneE164,
        type: "BIRTHDAY",
        discountLabel: effectiveCfg.offerLabel,
        validDays: effectiveCfg.validDays,
        templateName: "birthday_offer",
      });

      if (ok) summary.sent += 1;
      else summary.failed += 1;
    }
  }

  return summary;
}

export async function runWinbackSweep(inactiveDays = 30, now = new Date()): Promise<SweepSummary> {
  const summary: SweepSummary = { processed: 0, sent: 0, skipped: 0, failed: 0 };
  const inactiveCutoff = new Date(now.getTime() - inactiveDays * 24 * 60 * 60 * 1000);
  const dedupCutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const restaurants = await db.restaurant.findMany({
    where: { isActive: true },
    select: { id: true, name: true, whatsappPhoneId: true },
  });

  for (const restaurant of restaurants) {
    const winbackCfg = await db.campaignConfig.findUnique({
      where: { restaurantId_type: { restaurantId: restaurant.id, type: "WINBACK" } },
      select: { enabled: true, offerLabel: true, validDays: true },
    });
    const effectiveCfg = winbackCfg ?? DEFAULT_CAMPAIGN_CONFIGS.WINBACK;
    if (!effectiveCfg.enabled) continue;

    const candidates = await db.customer.findMany({
      where: {
        restaurantId: restaurant.id,
        optedIn: true,
        optedOutAt: null,
        lastVisitAt: { lt: inactiveCutoff },
      },
      select: { id: true, name: true, phoneE164: true },
      take: 200,
    });

    for (const customer of candidates) {
      summary.processed += 1;

      const alreadySent = await db.messageLog.findFirst({
        where: {
          restaurantId: restaurant.id,
          customerId: customer.id,
          campaignType: "WINBACK",
          sentAt: { gte: dedupCutoff },
          status: { in: ["SENT", "DELIVERED", "READ"] },
        },
        select: { id: true },
      });

      if (alreadySent) {
        summary.skipped += 1;
        continue;
      }

      const ok = await dispatchCampaignOffer({
        restaurantId: restaurant.id,
        restaurantName: restaurant.name,
        restaurantPhoneId: restaurant.whatsappPhoneId,
        customerId: customer.id,
        customerName: customer.name,
        phoneE164: customer.phoneE164,
        type: "WINBACK",
        discountLabel: effectiveCfg.offerLabel,
        validDays: effectiveCfg.validDays,
        templateName: "winback_offer",
      });

      if (ok) summary.sent += 1;
      else summary.failed += 1;
    }
  }

  return summary;
}
