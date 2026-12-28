import { NextRequest, NextResponse } from "next/server";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(["OWNER", "MANAGER"], "KDS");
  if (!auth.ok) return auth.response;

  const { id } = await context.params;
  const deleted = await db.deliveryBoy.deleteMany({
    where: { id, restaurantId: auth.session.restaurantId },
  });

  if (deleted.count === 0) {
    return NextResponse.json({ error: "Delivery rider not found" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}
