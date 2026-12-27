import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validators/common";
import { normalizeIndianPhoneE164 } from "@/lib/phone";
import { createAndSendVerificationCode } from "@/server/services/verification.service";
import { logger } from "@/lib/logger";

const sendSchema = z.object({
  channel: z.enum(["EMAIL", "PHONE"]),
  target: z.string().trim().min(3).max(120),
});

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const rl = checkRateLimit(`otp-send:${ip}`, 8, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait a minute and try again." },
      { status: 429 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = sendSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Valid channel and email/phone are required" }, { status: 400 });
  }

  let normalizedTarget: string;
  if (parsed.data.channel === "EMAIL") {
    const emailRes = emailSchema.safeParse(parsed.data.target);
    if (!emailRes.success) {
      return NextResponse.json(
        { error: emailRes.error.issues[0]?.message ?? "Enter a valid email address" },
        { status: 400 },
      );
    }
    normalizedTarget = emailRes.data;
  } else {
    const phone = normalizeIndianPhoneE164(parsed.data.target);
    if (!phone) {
      return NextResponse.json(
        { error: "Enter a valid 10-digit Indian mobile number (starts with 6–9)" },
        { status: 400 },
      );
    }
    normalizedTarget = phone;
  }

  try {
    const result = await createAndSendVerificationCode({
      channel: parsed.data.channel,
      target: normalizedTarget,
    });
    return NextResponse.json({
      ok: true,
      target: normalizedTarget,
      ...result,
    });
  } catch (err) {
    const rawMsg = err instanceof Error ? err.message : "";
    logger.error({ err, channel: parsed.data.channel }, "Failed to send OTP");

    if (rawMsg.includes("only send testing emails")) {
      return NextResponse.json(
        {
          error:
            "Resend is still in test mode: verify your domain (dineloop.store) in Resend to send OTPs to other email addresses.",
        },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Could not send verification code right now. Please try again." },
      { status: 500 },
    );
  }
}
