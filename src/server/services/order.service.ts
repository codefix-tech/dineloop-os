import type { CouponType } from "@prisma/client";
import { db } from "@/server/db";
import { normalizeIndianPhoneE164 } from "@/lib/phone";
import { canAccessModule } from "@/lib/plans";

const DISCOUNT_PERCENT_BY_TYPE: Record<CouponType, number> = {
  WELCOME: 10,
  WINBACK: 15,
  BIRTHDAY: 20,
  MANUAL: 10,
};

export function calculateDiscountPaise(subtotalPaise: number, couponType: CouponType): number {
  const pct = DISCOUNT_PERCENT_BY_TYPE[couponType] ?? 10;
  return Math.round((subtotalPaise * pct) / 100);
}

/**
 * Restaurant GST calculation using configurable restaurant GST rate (0–28%).
 */
export function calculateGstPaise(taxablePaise: number, gstPercent = 5): number {
  if (taxablePaise <= 0 || gstPercent <= 0) return 0;
  return Math.round((taxablePaise * gstPercent) / 100);
}

export function generateInvoiceNumber(): string {
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  const datePart = new Date().toISOString().slice(2, 10).replace(/-/g, "");
  return `INV-${datePart}-${rand}`;
}

export async function placeTableOrder(params: {
  restaurantSlug: string;
  tableToken?: string;
  orderType?: "DINE_IN" | "DELIVERY";
  guestName: string;
  customerPhone?: string;
  deliveryAddress?: string;
  items: Array<{ menuItemId: string; quantity: number }>;
  couponCode?: string;
  notes?: string;
}) {
  const orderType = params.orderType ?? "DINE_IN";
  const restaurant = await db.restaurant.findFirst({
    where: { slug: params.restaurantSlug, isActive: true },
    select: { id: true, plan: true, gstPercent: true },
  });
  if (!restaurant) {
    throw new Error("Restaurant not found");
  }
  if (!canAccessModule(restaurant.plan, "KDS")) {
    throw new Error("Online ordering is not enabled for this restaurant.");
  }

  let tableId: string | null = null;
  if (orderType === "DINE_IN" && params.tableToken) {
    const table = await db.table.findFirst({
      where: { restaurantId: restaurant.id, qrToken: params.tableToken },
      select: { id: true },
    });
    tableId = table?.id ?? null;
  }

  const menuItemIds = [...new Set(params.items.map((i) => i.menuItemId))];
  const dbItems = await db.menuItem.findMany({
    where: {
      restaurantId: restaurant.id,
      id: { in: menuItemIds },
      isAvailable: true,
    },
    select: { id: true, name: true, pricePaise: true },
  });

  const itemById = new Map(dbItems.map((m) => [m.id, m]));
  if (itemById.size !== menuItemIds.length) {
    throw new Error("One or more selected menu items are unavailable");
  }

  let subtotalPaise = 0;
  const orderItemsData = params.items.map((reqItem) => {
    const menu = itemById.get(reqItem.menuItemId)!;
    subtotalPaise += menu.pricePaise * reqItem.quantity;
    return {
      menuItemId: menu.id,
      name: menu.name,
      unitPaise: menu.pricePaise,
      quantity: reqItem.quantity,
    };
  });

  const normalizedCoupon = params.couponCode?.trim().toUpperCase();

  return db.$transaction(async (tx) => {
    let discountPaise = 0;
    let appliedCode: string | null = null;
    let matchedCustomerId: string | null = null;

    if (normalizedCoupon) {
      const coupon = await tx.coupon.findFirst({
        where: {
          restaurantId: restaurant.id,
          code: normalizedCoupon,
          redeemedAt: null,
          expiresAt: { gt: new Date() },
        },
        select: { id: true, code: true, type: true, customerId: true },
      });

      if (!coupon) {
        throw new Error("Coupon code is invalid, expired, or already used");
      }

      const redeemed = await tx.coupon.updateMany({
        where: { id: coupon.id, redeemedAt: null },
        data: { redeemedAt: new Date() },
      });

      if (redeemed.count === 0) {
        throw new Error("Coupon was already redeemed");
      }

      discountPaise = calculateDiscountPaise(subtotalPaise, coupon.type);
      appliedCode = coupon.code;
      matchedCustomerId = coupon.customerId;
    }

    // Record returning visit on order placement so 30-day Win-Back stays accurate.
    if (!matchedCustomerId && params.customerPhone) {
      const phoneE164 = normalizeIndianPhoneE164(params.customerPhone);
      if (phoneE164) {
        const existingCustomer = await tx.customer.findUnique({
          where: {
            restaurantId_phoneE164: {
              restaurantId: restaurant.id,
              phoneE164,
            },
          },
          select: { id: true },
        });
        matchedCustomerId = existingCustomer?.id ?? null;
      }
    }

    if (matchedCustomerId) {
      await tx.customer.update({
        where: { id: matchedCustomerId },
        data: { lastVisitAt: new Date(), visitCount: { increment: 1 } },
      });
      await tx.visit.create({
        data: {
          restaurantId: restaurant.id,
          customerId: matchedCustomerId,
          tableId,
        },
      });
    }

    let tableSession = tableId
      ? await tx.tableSession.findFirst({
          where: { restaurantId: restaurant.id, tableId, status: "OPEN" },
          select: { id: true },
        })
      : null;

    if (!tableSession) {
      tableSession = await tx.tableSession.create({
        data: {
          restaurantId: restaurant.id,
          tableId,
          status: "OPEN",
        },
        select: { id: true },
      });
    }

    const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
    const taxPaise = calculateGstPaise(taxablePaise, restaurant.gstPercent ?? 5);
    const totalPaise = taxablePaise + taxPaise;

    const order = await tx.order.create({
      data: {
        restaurantId: restaurant.id,
        tableSessionId: tableSession.id,
        invoiceNumber: generateInvoiceNumber(),
        orderType,
        paymentMethod: "UNPAID",
        guestName: params.guestName.trim(),
        customerPhone: orderType === "DELIVERY" ? params.customerPhone?.trim() || null : null,
        deliveryAddress: orderType === "DELIVERY" ? params.deliveryAddress?.trim() || null : null,
        estimatedMinutes: orderType === "DELIVERY" ? 35 : 20,
        subtotalPaise,
        taxPaise,
        discountPaise,
        totalPaise,
        couponCode: appliedCode,
        notes: params.notes?.trim() || null,
        items: { create: orderItemsData },
      },
      include: { items: true },
    });

    return order;
  });
}

export async function getActiveTableOrders(params: {
  restaurantSlug: string;
  tableToken?: string;
}) {
  if (!params.tableToken) return [];

  const restaurant = await db.restaurant.findFirst({
    where: { slug: params.restaurantSlug, isActive: true },
    select: { id: true },
  });
  if (!restaurant) return [];

  const table = await db.table.findFirst({
    where: { restaurantId: restaurant.id, qrToken: params.tableToken },
    select: { id: true },
  });
  if (!table) return [];

  const session = await db.tableSession.findFirst({
    where: { restaurantId: restaurant.id, tableId: table.id, status: "OPEN" },
    include: {
      orders: {
        where: { status: { not: "CANCELLED" } },
        orderBy: { createdAt: "desc" },
        include: { items: true },
      },
    },
  });

  return session?.orders ?? [];
}
