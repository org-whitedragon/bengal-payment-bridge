import { describe, expect, it } from "vitest";
import { verificationWaitRemaining } from "@/lib/checkout-policy";

describe("Checkout reference wait", () => {
  const start = "2026-12-01T00:21:00Z";
  const now = Date.parse(start);
  it("stops waiting after 15 seconds without treating payment as failed", () => {
    expect(verificationWaitRemaining(start, now + 14999)).toBe(1);
    expect(verificationWaitRemaining(start, now + 15000)).toBe(0);
    expect(verificationWaitRemaining(start, now + 60000)).toBe(0);
  });
  it("gives a corrected reference a fresh verification window", () => {
    expect(verificationWaitRemaining("2026-12-01T00:21:30Z", now + 30000)).toBe(15000);
  });
});