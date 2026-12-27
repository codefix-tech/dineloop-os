import { describe, expect, it } from "vitest";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

describe("rate-limit helper", () => {
  it("allows requests within the limit and blocks once exceeded", () => {
    const key = `test-rl-${Date.now()}-${Math.random()}`;
    const r1 = checkRateLimit(key, 2, 60_000);
    const r2 = checkRateLimit(key, 2, 60_000);
    const r3 = checkRateLimit(key, 2, 60_000);

    expect(r1.allowed).toBe(true);
    expect(r1.remaining).toBe(1);
    expect(r2.allowed).toBe(true);
    expect(r2.remaining).toBe(0);
    expect(r3.allowed).toBe(false);
    expect(r3.retryAfterSeconds).toBeGreaterThanOrEqual(1);
  });

  it("extracts client IP safely from headers", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "203.0.113.10" }))).toBe("203.0.113.10");
    expect(
      getClientIp(new Headers({ "x-forwarded-for": "198.51.100.5, 10.0.0.1" })),
    ).toBe("198.51.100.5");
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});
