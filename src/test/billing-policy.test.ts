import { describe, expect, it } from "vitest";
import { capacityAvailable, capacitySchema, planSchema, remainingSeconds, reviewSchema } from "@/lib/billing-policy";

describe("Subscription rules", () => {
  it("a one-brand plan prevents a second brand", () => {
    expect(capacityAvailable(0, 1)).toBe(true);
    expect(capacityAvailable(1, 1)).toBe(false);
  });
  it("a five-device plan prevents a sixth device", () => {
    expect(capacityAvailable(4, 5)).toBe(true);
    expect(capacityAvailable(5, 5)).toBe(false);
  });
  it("owner-configured unlimited capacity is allowed", () => {
    expect(capacitySchema.parse(-1)).toBe(-1);
    expect(capacityAvailable(10000, -1)).toBe(true);
  });
  it("zero is not a purchasable plan capacity", () => {
    expect(capacitySchema.safeParse(0).success).toBe(false);
  });
  it("a 30-day plan counts down from activation", () => {
    const start = Date.parse("2026-12-01T00:00:00Z");
    expect(remainingSeconds("2026-12-31T00:00:00Z", start)).toBe(30 * 86400);
  });
  it("the countdown stops at zero after expiry", () => {
    expect(remainingSeconds("2026-12-01T00:00:00Z", Date.parse("2026-12-02T00:00:00Z"))).toBe(0);
  });
  it("without a plan there is no countdown entitlement", () => {
    expect(remainingSeconds(null)).toBe(0);
  });
  it("the owner can define a budget plan with unlimited devices", () => {
    const plan = planSchema.parse({ name: "Basic 30", price: 50, duration_days: 30, brand_limit: 1, device_limit: -1, active: true });
    expect(plan.price).toBe(50);
    expect(plan.device_limit).toBe(-1);
  });
  it("manual approvals require a recorded verification reason", () => {
    expect(reviewSchema.safeParse({ id: "b85a8e08-2b51-4d82-bfea-1ff5267b71c8", approve: true, note: "" }).success).toBe(false);
  });
});