import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/server/db";
import { requireApiSession } from "@/server/auth";

const moveSchema = z.object({
  targetTableId: z.string().min(1),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiSession(undefined, "KDS");
  if (!auth.ok) return auth.response;
  const restaurantId = auth.session.restaurantId;

  const { id: sourceSessionId } = await context.params;
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = moveSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Select a destination table" }, { status: 400 });
  }

  try {
    const result = await db.$transaction(async (tx) => {
      const source = await tx.tableSession.findFirst({
        where: { id: sourceSessionId, restaurantId, status: "OPEN" },
        select: { id: true, tableId: true },
      });
      if (!source) {
        throw new Error("Open table session not found");
      }

      const targetTable = await tx.table.findFirst({
        where: { id: parsed.data.targetTableId, restaurantId },
        select: { id: true, label: true },
      });
      if (!targetTable) {
        throw new Error("Target table not found");
      }

      if (source.tableId === targetTable.id) {
        return { mode: "unchanged", targetLabel: targetTable.label };
      }

      const existingTargetSession = await tx.tableSession.findFirst({
        where: { restaurantId, tableId: targetTable.id, status: "OPEN" },
        select: { id: true },
      });

      if (existingTargetSession) {
        // Merge orders into target table's open session and close source session
        await tx.order.updateMany({
          where: { tableSessionId: source.id, restaurantId },
          data: { tableSessionId: existingTargetSession.id },
        });
        await tx.tableSession.update({
          where: { id: source.id },
          data: { status: "CLOSED", closedAt: new Date() },
        });
        return { mode: "merged", targetLabel: targetTable.label };
      }

      await tx.tableSession.update({
        where: { id: source.id },
        data: { tableId: targetTable.id },
      });
      return { mode: "moved", targetLabel: targetTable.label };
    });

    return NextResponse.json({ ok: true, ...result });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Could not shift table";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
