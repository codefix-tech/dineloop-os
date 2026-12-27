import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { emailSchema } from "@/lib/validators/common";
import { normalizeIndianPhoneE164 } from "@/lib/phone";
import { verifyAndConsumeCode } from "@/server/services/verification.service";

const checkSchema = z.object({
  channel: z.enum(["EMAIL", "PHONE"]),
  target: z.string().trim().min(3).max(120),
  code: z.string().trim().regex(/^\d{6}$/, "Enter the 6-digit verification code"),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const ipLimit = checkRateLimit(`otp-check:ip:${ip}`, 10, 60_000);
  if (!ipLimit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts. Please wait a minute." },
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

  const parsed = checkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Enter the 6-digit code" },
      { status: 400 },
    );
  }

  let normalizedTarget: string;
  if (parsed.data.channel === "EMAIL") {
    const emailRes = emailSchema.safeParse(parsed.data.target);
    if (!emailRes.success) {
      return NextResponse.json({ error: "Enter a valid email address" }, { status: 400 });
    }
    normalizedTarget = emailRes.data;
  } else {
    const phone = normalizeIndianPhoneE164(parsed.data.target);
    if (!phone) {
      return NextResponse.json({ error: "Enter a valid 10-digit Indian mobile number" }, { status: 400 });
    }
    normalizedTarget = phone;
  }

  // Per-target brute-force guard
  const targetLimit = checkRateLimit(`otp-check:target:${parsed.data.channel}:${normalizedTarget}`, 6, 5 * 60_000);
  if (!targetLimit.allowed) {
    return NextResponse.json(
      { error: "Too many verification attempts for this email/number. Please request a new OTP later." },
      {
        status: 429,
        headers: { "Retry-After": String(targetLimit.retryAfterSeconds) },
      },
    );
  }

  const result = await verifyAndConsumeCode({
    channel: parsed.data.channel,
    target: normalizedTarget,
    code: parsed.data.code,
  });

  if (!result.ok) {
    return NextResponse.json({ error: result.reason }, { status: 400 });
  }

  return NextResponse.json({ ok: true, verified: true, target: normalizedTarget });
}
