import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { OrderTracker, type TrackedOrder } from "@/components/public/order-tracker";

export const dynamic = "force-dynamic";

export default async function TrackOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const trimmed = id.trim();

  const order = await db.order.findFirst({
    where: {
      OR: [{ id: trimmed }, { invoiceNumber: trimmed.toUpperCase() }],
    },
    select: {
      id: true,
      invoiceNumber: true,
      orderType: true,
      status: true,
      paymentMethod: true,
      guestName: true,
      deliveryAddress: true,
      deliveryBoyName: true,
      deliveryBoyPhone: true,
      riderLat: true,
      riderLng: true,
      riderLocationUpdatedAt: true,
      estimatedMinutes: true,
      feedbackRating: true,
      feedbackComment: true,
      subtotalPaise: true,
      taxPaise: true,
      discountPaise: true,
      totalPaise: true,
      notes: true,
      createdAt: true,
      updatedAt: true,
      items: {
        select: {
          id: true,
          name: true,
          quantity: true,
          unitPaise: true,
        },
      },
      restaurant: {
        select: {
          name: true,
          slug: true,
          phone: true,
          address: true,
          googleReviewUrl: true,
        },
      },
    },
  });

  if (!order) {
    notFound();
  }

  const serialized: TrackedOrder = {
    ...order,
    riderLocationUpdatedAt: order.riderLocationUpdatedAt?.toISOString() ?? null,
    createdAt: order.createdAt.toISOString(),
    updatedAt: order.updatedAt.toISOString(),
  };

  return <OrderTracker initialOrder={serialized} />;
}
