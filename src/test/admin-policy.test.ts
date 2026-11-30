import { describe, expect, it } from "vitest";
import { adminEditSchema, telegramUrl, deviceConnection } from "@/lib/admin-policy";
const id = "b85a8e08-2b51-4d82-bfea-1ff5267b71c8";
describe("Owner administration rules", () => {
  it("cannot edit financial transaction status", () => {
    expect(() =>
      adminEditSchema.parse({ entity: "payments", id, patch: { status: "paid" } }),
    ).toThrow();
  });
  it("cannot change merchant ownership or credential fields", () => {
    expect(() =>
      adminEditSchema.parse({ entity: "merchants", id, patch: { owner_id: id } }),
    ).toThrow();
  });
  it("allows suspend and restore controls without merchant edits", () => {
    expect(
      adminEditSchema.parse({ entity: "merchant_controls", id, patch: { suspended: true } }).patch,
    ).toEqual({ suspended: true });
    expect(
      adminEditSchema.parse({ entity: "merchant_controls", id, patch: { suspended: false } }).patch,
    ).toEqual({ suspended: false });
  });
  it("revoked API credentials cannot be restored", () => {
    expect(() =>
      adminEditSchema.parse({ entity: "api_keys", id, patch: { revoked: false } }),
    ).toThrow();
  });
  it("allows Telegram support usernames", () => {
    expect(telegramUrl("@dragon_support")).toBe("https://t.me/dragon_support");
  });
  it("rejects unsafe support links", () => {
    expect(() => telegramUrl("javascript:alert(1)")).toThrow();
    expect(() => telegramUrl("https://t.me.evil.example/support")).toThrow();
  });
  it("inactive devices are never described as connected", () => {
    expect(deviceConnection(false, new Date().toISOString())).toBe("বন্ধ");
  });
});
