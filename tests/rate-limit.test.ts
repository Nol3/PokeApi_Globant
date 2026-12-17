import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, getClientIp, resetRateLimits } from "@/lib/server/rate-limit";

describe("checkRateLimit", () => {
  beforeEach(() => resetRateLimits());

  it("permite hasta el límite y bloquea el siguiente intento", () => {
    const now = 1_000_000;
    expect(checkRateLimit("ip", 2, 60_000, now).allowed).toBe(true);
    expect(checkRateLimit("ip", 2, 60_000, now + 10).allowed).toBe(true);
    const blocked = checkRateLimit("ip", 2, 60_000, now + 20);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBe(60);
  });

  it("vuelve a permitir cuando expira la ventana", () => {
    const now = 1_000_000;
    checkRateLimit("ip", 1, 60_000, now);
    expect(checkRateLimit("ip", 1, 60_000, now + 30_000).allowed).toBe(false);
    expect(checkRateLimit("ip", 1, 60_000, now + 60_001).allowed).toBe(true);
  });

  it("separa contadores por clave", () => {
    checkRateLimit("a", 1, 60_000, 1);
    expect(checkRateLimit("b", 1, 60_000, 2).allowed).toBe(true);
  });
});

describe("getClientIp", () => {
  it("usa la primera IP de x-forwarded-for", () => {
    const headers = new Headers({ "x-forwarded-for": "203.0.113.9, 10.0.0.1" });
    expect(getClientIp(headers)).toBe("203.0.113.9");
  });

  it("cae a x-real-ip o unknown", () => {
    expect(getClientIp(new Headers({ "x-real-ip": "198.51.100.2" }))).toBe("198.51.100.2");
    expect(getClientIp(new Headers())).toBe("unknown");
  });
});
