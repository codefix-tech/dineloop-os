import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

const patchSchema = z.object({
  isAvailable: z.boolean().optional(),
  category: z.string().trim().min(1).max(60).optional(),
  name: z.string().trim().min(1).max(100).optional(),
  description: z.string().trim().max(240).nullable().optional(),
  priceRupees: z.number().positive().max(100_000).optional(),
  isVeg: z.boolean().optional(),
});

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(undefined, "MENU");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const { id } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid payload" }, { status: 400 });
  }

  const isAvailabilityOnly =
    parsed.data.isAvailable !== undefined &&
    parsed.data.category === undefined &&
    parsed.data.name === undefined &&
    parsed.data.description === undefined &&
    parsed.data.priceRupees === undefined &&
    parsed.data.isVeg === undefined;

  if (!isAvailabilityOnly && session.role === "STAFF") {
    return NextResponse.json(
      { error: "Only owners or managers can edit menu details" },
      { status: 403 },
    );
  }

  const existing = await db.menuItem.findFirst({
    where: { id, restaurantId: session.restaurantId },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }

  const data: Record<string, unknown> = {};
  if (parsed.data.isAvailable !== undefined) data.isAvailable = parsed.data.isAvailable;
  if (parsed.data.category !== undefined) data.category = parsed.data.category;
  if (parsed.data.name !== undefined) data.name = parsed.data.name;
  if (parsed.data.description !== undefined) data.description = parsed.data.description || null;
  if (parsed.data.priceRupees !== undefined) data.pricePaise = Math.round(parsed.data.priceRupees * 100);
  if (parsed.data.isVeg !== undefined) data.isVeg = parsed.data.isVeg;

  const item = await db.menuItem.update({
    where: { id },
    data,
  });

  return NextResponse.json({ ok: true, item });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(["OWNER", "MANAGER"], "MENU");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  const { id } = await context.params;
  const existing = await db.menuItem.findFirst({
    where: { id, restaurantId: session.restaurantId },
    select: { id: true },
  });

  if (!existing) {
    return NextResponse.json({ error: "Menu item not found" }, { status: 404 });
  }

  try {
    await db.menuItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json(
      { error: "Item is part of past orders. Mark it as Sold Out instead of deleting." },
      { status: 409 },
    );
  }
}
