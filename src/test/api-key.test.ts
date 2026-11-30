import { describe, expect, it } from "vitest";
import { generateApiKey, readApiKey } from "@/lib/api-key";

describe("API key formats", () => {
  it("generates a 32-character plain alphanumeric key", () => {
    expect(generateApiKey()).toMatch(/^[A-Za-z0-9]{32}$/);
    expect(generateApiKey()).not.toBe(generateApiKey());
  });
  for (const header of ["Authorization", "X-API-KEY", "RT-API-KEY"]) {
    it(`accepts a plain key via ${header}`, () => {
      const key = "a".repeat(32);
      expect(readApiKey(new Headers({ [header]: header === "Authorization" ? `Bearer ${key}` : key }))).toBe(key);
    });
  }
  it("preserves existing live and test keys", () => {
    for (const mode of ["live", "test"]) {
      const key = `sk_${mode}_${"a".repeat(32)}`;
      expect(readApiKey(new Headers({ Authorization: `Bearer ${key}` }))).toBe(key);
    }
  });
  it("rejects missing, malformed and conflicting credentials", () => {
    expect(readApiKey(new Headers())).toBeNull();
    expect(readApiKey(new Headers({ "X-API-KEY": "short" }))).toBeNull();
    expect(readApiKey(new Headers({ Authorization: `Bearer ${"a".repeat(32)}`, "X-API-KEY": "b".repeat(32) }))).toBeNull();
  });
});