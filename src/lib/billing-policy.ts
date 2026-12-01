import { z } from "zod";

export const capacitySchema = z.union([z.literal(-1), z.number().int().min(1).max(1000)]);
export const planSchema = z.object({ name: z.string().trim().min(1).max(80), price: z.number().min(0).max(1000000), duration_days: z.number().int().min(1).max(3650), brand_limit: capacitySchema, device_limit: capacitySchema, active: z.boolean() });
export const reviewSchema = z.object({ id: z.string().uuid(), approve: z.boolean(), note: z.string().trim().min(3).max(500) });
export const billingStateSchema = z.object({ balance: z.number(), free_pass: z.boolean(), enabled: z.boolean(), brands: z.number(), devices: z.number(), subscription: z.object({ plan_id: z.string().nullable(), plan_name: z.string(), brand_limit: z.number(), device_limit: z.number(), started_at: z.string(), expires_at: z.string() }).nullable() });
export const depositsSchema = z.array(z.object({ id: z.string(), payment_id: z.string(), amount: z.number(), created_at: z.string(), status: z.string(), trx_id: z.string().nullable(), provider: z.string().nullable(), review_reason: z.string().nullable() }));
export const remainingSeconds = (expires: string | null, now = Date.now()) => expires ? Math.max(0, Math.floor((new Date(expires).getTime() - now) / 1000)) : 0;
export const capacityAvailable = (used: number, limit: number) => limit === -1 || used < limit;
export const limitLabel = (limit: number) => limit === -1 ? "আনলিমিটেড" : String(limit);