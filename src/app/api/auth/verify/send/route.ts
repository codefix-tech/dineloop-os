import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validators/common";
import { normalizeIndianPhoneE164 } from "@/lib/phone";
import {
  createAndSendVerificationCode,
  OtpRateLimitError,
} from "@/server/services/verification.service";
import { logger } from "@/lib/logger";

const sendSchema = z.object({
  channel: z.enum(["EMAIL", "PHONE"]),
  target: z.string().trim().min(3).max(120),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const ipLimit = checkRateLimit(`otp-send:ip:${ip}`, 5, 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests. Please wait a minute and try again." },
      {
        status: 429,
        headers: { "Retry-After": String(ipLimit.retryAfterSeconds) },
      },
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

  // Fast per-target burst guard before hitting the database
  const targetLimit = checkRateLimit(`otp-send:target:${parsed.data.channel}:${normalizedTarget}`, 3, 5 * 60_000);
  if (!targetLimit.allowed) {
    return NextResponse.json(
      { error: "Too many OTP requests for this email/number. Please wait a few minutes." },
      {
        status: 429,
        headers: { "Retry-After": String(targetLimit.retryAfterSeconds) },
      },
    );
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
    if (err instanceof OtpRateLimitError) {
      return NextResponse.json(
        { error: err.message },
        {
          status: 429,
          headers: { "Retry-After": String(err.retryAfterSeconds) },
        },
      );
    }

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

    if (rawMsg.includes("domain is not verified")) {
      return NextResponse.json(
        {
          error:
            "Sender domain (dineloop.store) is not verified in Resend yet. Click Verify DNS Records in https://resend.com/domains and try again.",
        },
        { status: 400 },
      );
    }

    if (
      rawMsg.includes("META_132001") ||
      rawMsg.includes("template name") ||
      rawMsg.includes("does not exist")
    ) {
      return NextResponse.json(
        {
          error:
            "WhatsApp OTP template is not created/approved in Meta WhatsApp Manager yet. Verify with Email OTP (leave mobile optional) or create the authentication template in Meta.",
        },
        { status: 400 },
      );
    }

    if (err instanceof Error && err.name === "WhatsAppApiError") {
      return NextResponse.json(
        { error: `WhatsApp OTP delivery failed: ${rawMsg}` },
        { status: 400 },
      );
    }

    return NextResponse.json(
      { error: "Could not send verification code right now. Please try again." },
      { status: 500 },
    );
  }
}
