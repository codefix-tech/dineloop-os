import { notFound } from "next/navigation";
import { db } from "@/server/db";
import { RiderGpsClient } from "@/components/public/rider-gps-client";

export const dynamic = "force-dynamic";

export default async function RiderPage({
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
      status: true,
      guestName: true,
      customerPhone: true,
      deliveryAddress: true,
      deliveryBoyName: true,
      riderLat: true,
      riderLng: true,
      restaurant: { select: { name: true } },
    },
  });

  if (!order) {
    notFound();
  }

  return (
    <RiderGpsClient
      order={{
        id: order.id,
        invoiceNumber: order.invoiceNumber,
        status: order.status,
        guestName: order.guestName,
        customerPhone: order.customerPhone,
        deliveryAddress: order.deliveryAddress,
        restaurantName: order.restaurant.name,
        deliveryBoyName: order.deliveryBoyName,
        riderLat: order.riderLat,
        riderLng: order.riderLng,
      }}
    />
  );
}
