/** "shop.example.com" -> "shop-example"; falls back to the brand name. Pure, unit-tested. */
export function brandSlugFromDomain(input: string): string {
  const host = input.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
  const parts = host.split(".").filter(Boolean);
  const base = parts.length > 1 ? parts.slice(0, -1).join("-") : host;
  const slug = base.replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 32);
  return slug || "brand";
}
