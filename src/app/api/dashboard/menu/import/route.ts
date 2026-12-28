import { NextRequest, NextResponse } from "next/server";
import { requireApiSession } from "@/server/auth";
import { extractMenuFromFile } from "@/server/services/menu-import.service";

const MAX_FILE_BYTES = 6 * 1024 * 1024; // 6 MB
const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "application/pdf",
]);

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["OWNER", "MANAGER"], "MENU");
  if (!auth.ok) return auth.response;

  let formData: FormData;
  try {
    formData = await req.formData();
  } catch {
    return NextResponse.json({ error: "Expected multipart/form-data upload" }, { status: 400 });
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "Please attach a menu photo or PDF file" }, { status: 400 });
  }

  if (file.size === 0 || file.size > MAX_FILE_BYTES) {
    return NextResponse.json(
      { error: "File must be non-empty and under 6 MB" },
      { status: 400 }
    );
  }

  const mimeType = file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    return NextResponse.json(
      { error: "Unsupported file type. Upload PNG, JPEG, WebP, or PDF." },
      { status: 400 }
    );
  }

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const base64 = buffer.toString("base64");
    const result = await extractMenuFromFile({ base64, mimeType });

    if (result.items.length === 0) {
      return NextResponse.json(
        { error: "No menu dishes with prices could be detected in this file. Try a clearer photo or PDF." },
        { status: 422 }
      );
    }

    return NextResponse.json({
      ok: true,
      provider: result.provider,
      items: result.items,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to analyze menu file";
    return NextResponse.json({ error: message }, { status: 422 });
  }
}
