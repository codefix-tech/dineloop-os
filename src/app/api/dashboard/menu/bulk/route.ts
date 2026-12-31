import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

const bulkMenuItemSchema = z.object({
  category: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(100),
  description: z.string().trim().max(240).optional(),
  priceRupees: z.number().positive().max(100_000),
  isVeg: z.boolean().default(true),
});

const bulkCreateSchema = z.object({
  items: z.array(bulkMenuItemSchema).min(1).max(250),
});

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["OWNER", "MANAGER"], "MENU");
  if (!auth.ok) return auth.response;
  const session = auth.session;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bulkCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid bulk menu items payload" }, { status: 400 });
  }

  const items = await db.$transaction(
    parsed.data.items.map((entry) =>
      db.menuItem.create({
        data: {
          restaurantId: session.restaurantId,
          category: entry.category,
          name: entry.name,
          description: entry.description || null,
          pricePaise: Math.round(entry.priceRupees * 100),
          isVeg: entry.isVeg,
        },
      })
    )
  );

  return NextResponse.json({ ok: true, items }, { status: 201 });
}
