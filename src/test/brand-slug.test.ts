import { describe, expect, it } from "vitest";
import { brandSlugFromDomain } from "@/lib/brand-slug";

describe("brandSlugFromDomain", () => {
  it("uses the domain name without its ending", () => expect(brandSlugFromDomain("example.com")).toBe("example"));
  it("keeps subdomains and drops www", () => expect(brandSlugFromDomain("https://www.shop.99xbet.com/")).toBe("shop-99xbet"));
  it("falls back to the brand name", () => expect(brandSlugFromDomain("99x Bet")).toBe("99x-bet"));
});
