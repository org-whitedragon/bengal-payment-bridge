import { z } from "zod";

export const ADMIN_SESSION_SECONDS = 7200;
export const editSchemas = {
  merchants: z
    .object({
      business_name: z.string().trim().min(1).max(100).optional(),
      custom_domain: z.string().trim().max(200).nullable().optional(),
      match_window_minutes: z.number().int().min(1).max(120).optional(),
    })
    .strict(),
  brands: z
    .object({
      name: z.string().trim().min(1).max(100).optional(),
      domain: z.string().max(200).nullable().optional(),
      support_email: z
        .union([z.email(), z.literal("")])
        .nullable()
        .optional(),
      mobile_number: z.string().max(20).nullable().optional(),
      active: z.boolean().optional(),
    })
    .strict(),
  devices: z
    .object({ name: z.string().trim().min(1).max(100).optional(), active: z.boolean().optional() })
    .strict(),
  payment_numbers: z
    .object({
      number: z
        .string()
        .regex(/^01\d{9}$/)
        .optional(),
      daily_limit: z.number().positive().max(10000000).optional(),
      priority: z.number().int().min(0).max(1000).optional(),
      active: z.boolean().optional(),
    })
    .strict(),
  api_keys: z.object({ revoked: z.literal(true) }).strict(),
  merchant_controls: z.object({ suspended: z.boolean() }).strict(),
  brand_controls: z.object({ suspended: z.boolean() }).strict(),
};
export type AdminEntity = keyof typeof editSchemas;
export const adminEditSchema = z
  .object({
    entity: z.enum([
      "merchants",
      "brands",
      "devices",
      "payment_numbers",
      "api_keys",
      "merchant_controls",
      "brand_controls",
    ]),
    id: z.uuid(),
    patch: z.record(z.string(), z.unknown()),
  })
  .transform((value) => ({ ...value, patch: editSchemas[value.entity].parse(value.patch) }));
export function telegramUrl(value: string) {
  const trimmed = value.trim();
  if (!trimmed) return "";
  const candidate = trimmed.startsWith("@") ? `https://t.me/${trimmed.slice(1)}` : trimmed;
  const url = new URL(candidate);
  if (
    url.protocol !== "https:" ||
    url.hostname !== "t.me" ||
    url.username ||
    url.password ||
    url.port ||
    !/^\/[A-Za-z0-9_+\-]{3,100}$/.test(url.pathname) ||
    url.search ||
    url.hash
  )
    throw new Error("সঠিক Telegram লিংক বা @username দিন");
  return url.href;
}
export function deviceConnection(active: boolean, lastSeen: string | null, now = Date.now()) {
  if (!active) return "বন্ধ";
  if (!lastSeen) return "এখনও সংযুক্ত হয়নি";
  return now - new Date(lastSeen).getTime() <= 10 * 60 * 1000 ? "সাম্প্রতিক সংযোগ" : "সংযোগ পুরোনো";
}
