import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

const updatePlanSchema = z.object({
  plan: z.enum(["RETENTION", "FULL_POS", "CUSTOM"]),
});

export async function PATCH(req: NextRequest) {
  const auth = await requireApiSession(["OWNER"]);
  if (!auth.ok) return auth.response;

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = updatePlanSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid subscription plan" }, { status: 400 });
  }

  const updated = await db.restaurant.update({
    where: { id: auth.session.restaurantId },
    data: { plan: parsed.data.plan },
    select: { id: true, plan: true },
  });

  return NextResponse.json({ ok: true, plan: updated.plan });
}
