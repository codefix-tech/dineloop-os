import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";
import { isLikelyFakeIndianPhone } from "@/lib/phone";
import { optInSchema } from "@/lib/validators/opt-in";
import { db } from "@/server/db";
import {
  captureCustomerOptIn,
  RestaurantNotFoundError,
} from "@/server/services/customer.service";
import {
  OPTIN_LOCK_COOKIE,
  readClaimedWelcomeMap,
  writeClaimedWelcomeCookie,
} from "@/server/services/optin-guard";
import { logger } from "@/lib/logger";

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
  }

  const parsed = optInSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Validation failed",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 },
    );
  }

  if (isLikelyFakeIndianPhone(parsed.data.phone)) {
    return NextResponse.json(
      { error: "Please enter a valid personal WhatsApp number to claim your coupon." },
      { status: 400 },
    );
  }

  const slug = parsed.data.restaurantSlug;
  const burst = checkRateLimit(`optin:burst:${slug}:${ip}`, 3, 5 * 60_000);
  if (!burst.allowed) {
    return NextResponse.json(
      { error: "Too many coupon attempts from this network. Please wait a few minutes." },
      { status: 429, headers: { "Retry-After": String(burst.retryAfterSeconds) } },
    );
  }

  const hourly = checkRateLimit(`optin:hr:${slug}:${ip}`, 6, 60 * 60_000);
  if (!hourly.allowed) {
    return NextResponse.json(
      { error: "Hourly welcome offer limit reached for this device/network." },
      { status: 429, headers: { "Retry-After": String(hourly.retryAfterSeconds) } },
    );
  }

  // Enforce 1 welcome coupon per device/browser per restaurant even if a different number is entered.
  const existingCookie = req.cookies.get(OPTIN_LOCK_COOKIE)?.value;
  const claimedMap = readClaimedWelcomeMap(existingCookie);
  const existingCode = claimedMap[slug];
  if (existingCode) {
    const existingCoupon = await db.coupon.findFirst({
      where: {
        code: existingCode,
        restaurant: { slug, isActive: true },
      },
      select: {
        code: true,
        discountLabel: true,
        expiresAt: true,
        redeemedAt: true,
      },
    });

    if (existingCoupon) {
      return NextResponse.json(
        {
          ok: true,
          alreadyClaimed: true,
          welcomeCoupon: {
            code: existingCoupon.code,
            discountLabel: existingCoupon.discountLabel,
            expiresAt: existingCoupon.expiresAt,
            redeemed: Boolean(existingCoupon.redeemedAt),
          },
        },
        { status: 200 },
      );
    }
  }

  try {
    const result = await captureCustomerOptIn(parsed.data);
    const res = NextResponse.json(
      { ok: true, ...result },
      { status: result.isNewCustomer ? 201 : 200 },
    );

    if (result.welcomeCoupon?.code) {
      const cookieVal = writeClaimedWelcomeCookie(
        existingCookie,
        slug,
        result.welcomeCoupon.code,
      );
      res.cookies.set(OPTIN_LOCK_COOKIE, cookieVal, {
        httpOnly: true,
        sameSite: "lax",
        secure: process.env.NODE_ENV === "production",
        path: "/",
        maxAge: 30 * 24 * 3600,
      });
    }

    return res;
  } catch (err) {
    if (err instanceof RestaurantNotFoundError) {
      return NextResponse.json({ error: "Restaurant not found" }, { status: 404 });
    }
    logger.error({ err }, "Unexpected error in /api/public/opt-in");
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
