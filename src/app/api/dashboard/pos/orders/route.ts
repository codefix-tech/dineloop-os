import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";
import {
  calculateDiscountPaise,
  calculateGstPaise,
  generateInvoiceNumber,
} from "@/server/services/order.service";

const posOrderSchema = z.object({
  orderType: z.enum(["DINE_IN", "TAKEAWAY", "DELIVERY"]),
  tableId: z.string().optional(),
  guestName: z.string().trim().min(1).max(60).default("Walk-In Guest"),
  customerPhone: z.string().trim().max(20).optional(),
  deliveryAddress: z.string().trim().max(240).optional(),
  estimatedMinutes: z.number().int().min(5).max(240).optional(),
  couponCode: z.string().trim().max(32).optional(),
  paymentMethod: z.enum(["UNPAID", "CASH", "UPI", "CARD"]).default("UNPAID"),
  paymentReference: z.string().trim().max(40).optional(),
  settleNow: z.boolean().default(false),
  items: z
    .array(
      z.object({
        menuItemId: z.string().min(1),
        quantity: z.number().int().min(1).max(50),
      }),
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(undefined, "POS");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = posOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid POS order payload" }, { status: 400 });
  }

  const data = parsed.data;
  const menuItemIds = [...new Set(data.items.map((i) => i.menuItemId))];
  const dbItems = await db.menuItem.findMany({
    where: {
      restaurantId: session.restaurantId,
      id: { in: menuItemIds },
      isAvailable: true,
    },
    select: { id: true, name: true, pricePaise: true },
  });

  const itemById = new Map(dbItems.map((m) => [m.id, m]));
  if (itemById.size !== menuItemIds.length) {
    return NextResponse.json(
      { error: "One or more selected items are unavailable" },
      { status: 400 },
    );
  }

  let subtotalPaise = 0;
  const orderItemsData = data.items.map((reqItem) => {
    const menu = itemById.get(reqItem.menuItemId)!;
    subtotalPaise += menu.pricePaise * reqItem.quantity;
    return {
      menuItemId: menu.id,
      name: menu.name,
      unitPaise: menu.pricePaise,
      quantity: reqItem.quantity,
    };
  });

  try {
    const order = await db.$transaction(async (tx) => {
      let discountPaise = 0;
      let appliedCode: string | null = null;
      const normalizedCoupon = data.couponCode?.trim().toUpperCase();

      if (normalizedCoupon) {
        const coupon = await tx.coupon.findFirst({
          where: {
            restaurantId: session.restaurantId,
            code: normalizedCoupon,
            redeemedAt: null,
            expiresAt: { gt: new Date() },
          },
          select: { id: true, code: true, type: true },
        });
        if (!coupon) {
          throw new Error("Coupon is invalid, expired, or already used");
        }
        const redeemed = await tx.coupon.updateMany({
          where: { id: coupon.id, redeemedAt: null },
          data: { redeemedAt: new Date(), redeemedByUserId: session.userId },
        });
        if (redeemed.count === 0) {
          throw new Error("Coupon already redeemed");
        }
        discountPaise = calculateDiscountPaise(subtotalPaise, coupon.type);
        appliedCode = coupon.code;
      }

      let tableId: string | null = null;
      if (data.orderType === "DINE_IN" && data.tableId) {
        const table = await tx.table.findFirst({
          where: { id: data.tableId, restaurantId: session.restaurantId },
          select: { id: true },
        });
        tableId = table?.id ?? null;
      }

      let tableSession = tableId
        ? await tx.tableSession.findFirst({
            where: { restaurantId: session.restaurantId, tableId, status: "OPEN" },
            select: { id: true },
          })
        : null;

      if (!tableSession) {
        tableSession = await tx.tableSession.create({
          data: {
            restaurantId: session.restaurantId,
            tableId,
            status: data.settleNow ? "CLOSED" : "OPEN",
            paymentMethod: data.settleNow ? data.paymentMethod : "UNPAID",
            paymentReference: data.settleNow ? data.paymentReference || null : null,
            closedAt: data.settleNow ? new Date() : null,
          },
          select: { id: true },
        });
      } else if (data.settleNow) {
        await tx.tableSession.update({
          where: { id: tableSession.id },
          data: {
            status: "CLOSED",
            paymentMethod: data.paymentMethod,
            paymentReference: data.paymentReference || null,
            closedAt: new Date(),
          },
        });
      }

      const restaurant = await tx.restaurant.findUnique({
        where: { id: session.restaurantId },
        select: { gstPercent: true },
      });
      const taxablePaise = Math.max(0, subtotalPaise - discountPaise);
      const taxPaise = calculateGstPaise(taxablePaise, restaurant?.gstPercent ?? 5);
      const totalPaise = taxablePaise + taxPaise;

      return tx.order.create({
        data: {
          restaurantId: session.restaurantId,
          tableSessionId: tableSession.id,
          invoiceNumber: generateInvoiceNumber(),
          orderType: data.orderType,
          paymentMethod: data.settleNow ? data.paymentMethod : "UNPAID",
          paymentReference: data.settleNow ? data.paymentReference || null : null,
          guestName: data.guestName,
          customerPhone: data.orderType === "DELIVERY" ? data.customerPhone || null : null,
          deliveryAddress: data.orderType === "DELIVERY" ? data.deliveryAddress || null : null,
          estimatedMinutes:
            data.estimatedMinutes ?? (data.orderType === "DELIVERY" ? 35 : 20),
          subtotalPaise,
          taxPaise,
          discountPaise,
          totalPaise,
          couponCode: appliedCode,
          items: { create: orderItemsData },
        },
        include: { items: true },
      });
    });

    return NextResponse.json({ ok: true, order }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Could not create POS order";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
