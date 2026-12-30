import type { CouponType } from "@prisma/client";
import { db } from "@/server/db";
import { logger } from "@/lib/logger";
import { getDatePartsInTimezone } from "@/lib/cron-auth";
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

export interface SweepSummary {
  processed: number;
  sent: number;
  skipped: number;
  failed: number;
}

export interface SweepOptions {
  now?: Date;
  restaurantId?: string;
}

const STALE_QUEUED_MS = 5 * 60 * 1000;
const WINBACK_BATCH_LIMIT = 200;

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Checks whether a stored UTC DOB matches today's month/day in the restaurant timezone.
 * Guests born on Feb 29 receive birthday messages on Feb 28 in non-leap years.
 */
export function matchesBirthday(
  dob: Date,
  today: { year: number; month: number; day: number },
): boolean {
  const dobMonth = dob.getUTCMonth() + 1;
  const dobDay = dob.getUTCDate();
  if (dobMonth === today.month && dobDay === today.day) {
    return true;
  }
  if (dobMonth === 2 && dobDay === 29 && !isLeapYear(today.year) && today.month === 2 && today.day === 28) {
    return true;
  }
  return false;
}

async function hasRecentDispatch(params: {
  restaurantId: string;
  customerId: string;
  type: CouponType;
  dedupCutoff: Date;
  now: Date;
}): Promise<boolean> {
  const staleQueuedCutoff = new Date(params.now.getTime() - STALE_QUEUED_MS);
  const existing = await db.messageLog.findFirst({
    where: {
      restaurantId: params.restaurantId,
      customerId: params.customerId,
      campaignType: params.type,
      OR: [
        {
          sentAt: { gte: params.dedupCutoff },
          status: { in: ["SENT", "DELIVERED", "READ"] },
        },
        {
          sentAt: { gte: staleQueuedCutoff },
          status: "QUEUED",
        },
      ],
    },
    select: { id: true },
  });
  return Boolean(existing);
}

async function dispatchCampaignOffer(params: {
  restaurantId: string;
  restaurantName: string;
  restaurantLogoDataUrl?: string | null;
  restaurantContactEmail?: string | null;
  restaurantPhoneId: string | null;
  customerId: string;
  customerName: string;
  customerEmail?: string | null;
  phoneE164: string;
  type: CouponType;
  discountLabel: string;
  validDays: number;
  templateName: string;
  messageTemplate?: string;
  now: Date;
}): Promise<boolean> {
  const expiresAt = new Date(params.now.getTime() + params.validDays * 24 * 60 * 60 * 1000);
  const code = generateCouponCode(params.type);

  // Reserve a MessageLog row as QUEUED before calling the provider to prevent duplicate sends.
  const log = await db.messageLog.create({
    data: {
      restaurantId: params.restaurantId,
      customerId: params.customerId,
      campaignType: params.type,
      status: "QUEUED",
      sentAt: params.now,
    },
    select: { id: true },
  });

  const coupon = await db.coupon.create({
    data: {
      restaurantId: params.restaurantId,
      customerId: params.customerId,
      code,
      type: params.type,
      discountLabel: params.discountLabel,
      expiresAt,
    },
    select: { id: true, code: true },
  });

  try {
    const { message } = await generateCustomCampaignMessage({
      customerName: params.customerName.trim() || "Guest",
      restaurantName: params.restaurantName,
      eventType: params.type,
      couponCode: coupon.code,
      discountLabel: params.discountLabel,
      validDays: params.validDays,
      customTemplate: params.messageTemplate,
    });

    if (params.customerEmail) {
      const subjectPrefix =
        params.type === "BIRTHDAY"
          ? `Happy Birthday from ${params.restaurantName}`
          : params.type === "WINBACK"
            ? `We miss you at ${params.restaurantName}`
            : `Your offer from ${params.restaurantName}`;
      void sendBrandedCampaignEmail({
        restaurantName: params.restaurantName,
        restaurantLogoDataUrl: params.restaurantLogoDataUrl,
        replyToEmail: params.restaurantContactEmail,
        toEmail: params.customerEmail,
        subject: `${subjectPrefix} (${params.discountLabel})`,
        message,
        couponCode: coupon.code,
        discountLabel: params.discountLabel,
      });
    }

    const wa = getWhatsAppProvider();
    const { providerMessageId } = await wa.sendTemplate({
      toPhoneE164: params.phoneE164,
      templateName: params.templateName,
      variables: [
        params.customerName.trim() || "Guest",
        params.restaurantName,
        coupon.code,
        params.discountLabel,
      ],
      bodyText: message,
      restaurantPhoneId: params.restaurantPhoneId,
    });

    await db.messageLog.update({
      where: { id: log.id },
      data: {
        providerMessageId,
        status: "SENT",
        errorCode: null,
      },
    });
    return true;
  } catch (err) {
    const errorCode = formatWhatsAppError(err);
    logger.error(
      {
        err,
        errorCode,
        restaurantId: params.restaurantId,
        customerId: params.customerId,
        type: params.type,
      },
      "Campaign WhatsApp dispatch failed",
    );

    await db.messageLog.update({
      where: { id: log.id },
      data: {
        status: "FAILED",
        errorCode,
      },
    });

    // Only delete the coupon on definitive 4xx rejections (when Meta definitely did not accept it).
    // On timeouts / 5xx, keep the coupon so a late-delivered message still has a valid code.
    if (isDefinitiveClientRejection(err)) {
      await db.coupon.delete({ where: { id: coupon.id } }).catch(() => {});
    }

    return false;
  }
}

export async function runBirthdaySweep(
  nowOrOptions: Date | SweepOptions = new Date(),
): Promise<SweepSummary> {
  const now = nowOrOptions instanceof Date ? nowOrOptions : (nowOrOptions.now ?? new Date());
  const restaurantIdFilter = nowOrOptions instanceof Date ? undefined : nowOrOptions.restaurantId;

  const summary: SweepSummary = { processed: 0, sent: 0, skipped: 0, failed: 0 };
  const restaurants = await db.restaurant.findMany({
    where: {
      isActive: true,
      ...(restaurantIdFilter ? { id: restaurantIdFilter } : {}),
    },
    select: {
      id: true,
      name: true,
      timezone: true,
      whatsappPhoneId: true,
      logoDataUrl: true,
      contactEmail: true,
    },
  });

  const dedupCutoff = new Date(now.getTime() - 300 * 24 * 60 * 60 * 1000);
  const templateName = getMetaTemplateName("BIRTHDAY");

  for (const restaurant of restaurants) {
    try {
      const bdayCfg = await db.campaignConfig.findUnique({
        where: { restaurantId_type: { restaurantId: restaurant.id, type: "BIRTHDAY" } },
        select: { enabled: true, offerLabel: true, validDays: true, messageTemplate: true },
      });
      const effectiveCfg = bdayCfg ?? DEFAULT_CAMPAIGN_CONFIGS.BIRTHDAY;
      if (!effectiveCfg.enabled) continue;

      const today = getDatePartsInTimezone(now, restaurant.timezone);

      const candidates = await db.customer.findMany({
        where: {
          restaurantId: restaurant.id,
          optedIn: true,
          optedOutAt: null,
          dob: { not: null },
        },
        select: { id: true, name: true, email: true, phoneE164: true, dob: true },
      });

      for (const customer of candidates) {
        if (!customer.dob || !matchesBirthday(customer.dob, today)) continue;

        summary.processed += 1;

        const alreadySent = await hasRecentDispatch({
          restaurantId: restaurant.id,
          customerId: customer.id,
          type: "BIRTHDAY",
          dedupCutoff,
          now,
        });

        if (alreadySent) {
          summary.skipped += 1;
          continue;
        }

        const ok = await dispatchCampaignOffer({
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          restaurantLogoDataUrl: restaurant.logoDataUrl,
          restaurantContactEmail: restaurant.contactEmail,
          restaurantPhoneId: restaurant.whatsappPhoneId,
          customerId: customer.id,
          customerName: customer.name,
          customerEmail: customer.email,
          phoneE164: customer.phoneE164,
          type: "BIRTHDAY",
          discountLabel: effectiveCfg.offerLabel,
          validDays: effectiveCfg.validDays,
          templateName,
          messageTemplate: effectiveCfg.messageTemplate,
          now,
        });

        if (ok) summary.sent += 1;
        else summary.failed += 1;
      }
    } catch (err) {
      logger.error({ err, restaurantId: restaurant.id }, "Birthday sweep failed for restaurant");
      summary.failed += 1;
    }
  }

  return summary;
}

export async function runWinbackSweep(
  inactiveDays = 30,
  nowOrOptions: Date | SweepOptions = new Date(),
): Promise<SweepSummary> {
  const now = nowOrOptions instanceof Date ? nowOrOptions : (nowOrOptions.now ?? new Date());
  const restaurantIdFilter = nowOrOptions instanceof Date ? undefined : nowOrOptions.restaurantId;

  const summary: SweepSummary = { processed: 0, sent: 0, skipped: 0, failed: 0 };
  const inactiveCutoff = new Date(now.getTime() - inactiveDays * 24 * 60 * 60 * 1000);
  const dedupCutoff = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  const staleQueuedCutoff = new Date(now.getTime() - STALE_QUEUED_MS);
  const templateName = getMetaTemplateName("WINBACK");

  const restaurants = await db.restaurant.findMany({
    where: {
      isActive: true,
      ...(restaurantIdFilter ? { id: restaurantIdFilter } : {}),
    },
    select: {
      id: true,
      name: true,
      whatsappPhoneId: true,
      logoDataUrl: true,
      contactEmail: true,
    },
  });

  for (const restaurant of restaurants) {
    try {
      const winbackCfg = await db.campaignConfig.findUnique({
        where: { restaurantId_type: { restaurantId: restaurant.id, type: "WINBACK" } },
        select: { enabled: true, offerLabel: true, validDays: true, messageTemplate: true },
      });
      const effectiveCfg = winbackCfg ?? DEFAULT_CAMPAIGN_CONFIGS.WINBACK;
      if (!effectiveCfg.enabled) continue;

      // Exclude already-dispatched guests inside the query to prevent starvation past 200 customers.
      const candidates = await db.customer.findMany({
        where: {
          restaurantId: restaurant.id,
          optedIn: true,
          optedOutAt: null,
          lastVisitAt: { lt: inactiveCutoff },
          messageLogs: {
            none: {
              campaignType: "WINBACK",
              OR: [
                {
                  sentAt: { gte: dedupCutoff },
                  status: { in: ["SENT", "DELIVERED", "READ"] },
                },
                {
                  sentAt: { gte: staleQueuedCutoff },
                  status: "QUEUED",
                },
              ],
            },
          },
        },
        select: { id: true, name: true, email: true, phoneE164: true },
        orderBy: { lastVisitAt: "asc" },
        take: WINBACK_BATCH_LIMIT,
      });

      for (const customer of candidates) {
        summary.processed += 1;

        const alreadySent = await hasRecentDispatch({
          restaurantId: restaurant.id,
          customerId: customer.id,
          type: "WINBACK",
          dedupCutoff,
          now,
        });

        if (alreadySent) {
          summary.skipped += 1;
          continue;
        }

        const ok = await dispatchCampaignOffer({
          restaurantId: restaurant.id,
          restaurantName: restaurant.name,
          restaurantLogoDataUrl: restaurant.logoDataUrl,
          restaurantContactEmail: restaurant.contactEmail,
          restaurantPhoneId: restaurant.whatsappPhoneId,
          customerId: customer.id,
          customerName: customer.name,
          customerEmail: customer.email,
          phoneE164: customer.phoneE164,
          type: "WINBACK",
          discountLabel: effectiveCfg.offerLabel,
          validDays: effectiveCfg.validDays,
          templateName,
          messageTemplate: effectiveCfg.messageTemplate,
          now,
        });

        if (ok) summary.sent += 1;
        else summary.failed += 1;
      }
    } catch (err) {
      logger.error({ err, restaurantId: restaurant.id }, "Winback sweep failed for restaurant");
      summary.failed += 1;
    }
  }

  return summary;
}
