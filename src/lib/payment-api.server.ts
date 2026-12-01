import { z } from "zod";
import { authenticateApiKey, checkoutUrl, createPayment, publicPayment } from "./gateway.server";

const schema = z.object({
  amount: z.number().positive().max(1_000_000),
  invoice_id: z.string().max(100).optional(),
  customer_name: z.string().max(100).optional(),
  customer_phone: z.string().max(20).optional(),
  description: z.string().max(300).optional(),
  success_url: z.string().url().max(500).optional(),
  cancel_url: z.string().url().max(500).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-KEY, RT-API-KEY, RT-UDDOKTAPAY-API-KEY, Accept, X-Requested-With",
  "Access-Control-Max-Age": "86400",
} as const;

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", ...CORS_HEADERS } });

export const handleOptions = () => new Response(null, { status: 204, headers: CORS_HEADERS });

/** Reads JSON or form bodies; returns a plain object or null. */
async function readBody(request: Request): Promise<Record<string, unknown> | null> {
  const type = request.headers.get("content-type") ?? "";
  try {
    if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
      const form = await request.formData();
      const out: Record<string, unknown> = {};
      form.forEach((v, k) => { if (typeof v === "string") out[k] = v; });
      return out;
    }
    const text = await request.text();
    if (!text.trim()) return {};
    const parsed: unknown = JSON.parse(text);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

const str = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : typeof v === "number" ? String(v) : undefined);

/** Maps common gateway-plugin field names (UddoktaPay/Rupantor style) onto our payload. */
export function normalizeCreateBody(raw: Record<string, unknown>) {
  const amountRaw = raw["amount"];
  const amount = typeof amountRaw === "number" ? amountRaw : typeof amountRaw === "string" ? Number(amountRaw.replace(/,/g, "")) : NaN;
  const meta = raw["metadata"] ?? raw["meta_data"];
  const out: Record<string, unknown> = { amount };
  const set = (key: string, value: string | undefined) => { if (value !== undefined) out[key] = value; };
  set("invoice_id", str(raw["invoice_id"] ?? raw["order_id"] ?? raw["reference"]));
  set("customer_name", str(raw["customer_name"] ?? raw["full_name"] ?? raw["name"]));
  set("customer_phone", str(raw["customer_phone"] ?? raw["phone"] ?? raw["mobile"]));
  set("description", str(raw["description"]));
  set("success_url", str(raw["success_url"] ?? raw["redirect_url"] ?? raw["return_url"]));
  set("cancel_url", str(raw["cancel_url"]));
  if (meta && typeof meta === "object" && !Array.isArray(meta)) out["metadata"] = meta;
  else if (typeof meta === "string") { try { const m: unknown = JSON.parse(meta); if (m && typeof m === "object") out["metadata"] = m; } catch { /* ignore */ } }
  return out;
}

export async function handleCreatePayment(request: Request) {
  const auth = await authenticateApiKey(request);
  if (!auth) return json({ status: false, error: "invalid_api_key", message: "API key ভুল বা বাতিল" }, 401);
  const raw = await readBody(request);
  if (!raw) return json({ status: false, error: "invalid_payload", message: "Body must be JSON or form data" }, 422);
  const parsed = schema.safeParse(normalizeCreateBody(raw));
  if (!parsed.success) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("payment_activity").insert({ merchant_id: auth.merchantId, event: "creation_error", detail: "Invalid payment request fields" });
    return json({ status: false, error: "invalid_payload", message: "amount is required", issues: parsed.error.issues }, 422);
  }
  if (auth.brandId) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: brand } = await supabaseAdmin.from("brands").select("active").eq("id", auth.brandId).single();
    if (!brand?.active) return json({ status: false, error: "brand_inactive", message: "Brand is inactive" }, 403);
  }
  try {
    const payment = await createPayment(auth.merchantId, auth.mode, { ...parsed.data, brand_id: auth.brandId });
    const url = await checkoutUrl(auth.merchantId, payment.id, new URL(request.url).origin, auth.brandId);
    return json({ status: true, message: "Payment Url", payment_id: payment.id, checkout_url: url, payment_url: url, payment_status: payment.status, amount: Number(payment.amount), mode: payment.mode, expires_at: payment.expires_at }, 201);
  } catch {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("payment_activity").insert({ merchant_id: auth.merchantId, event: "creation_error", detail: "Payment creation failed" });
    return json({ status: false, error: "payment_creation_failed", message: "Payment could not be created" }, 500);
  }
}

export async function handleGetPayment(request: Request, id: string) {
  const auth = await authenticateApiKey(request);
  if (!auth) return json({ status: false, error: "invalid_api_key" }, 401);
  if (!z.uuid().safeParse(id).success) return json({ status: false, error: "not_found" }, 404);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let query = supabaseAdmin.from("payments").select("*").eq("id", id).eq("merchant_id", auth.merchantId).eq("mode", auth.mode);
  if (auth.brandId) query = query.eq("brand_id", auth.brandId);
  const { data } = await query.maybeSingle();
  if (!data) return json({ status: false, error: "not_found" }, 404);
  return json({ ...publicPayment(data), amount: Number(data.amount), status: data.status === "paid" ? "COMPLETED" : data.status.toUpperCase() });
}

/** POST verify: reads payment_id (or invoice_id holding our payment id) from the body. */
export async function handleVerifyPayment(request: Request) {
  const raw = (await readBody(request)) ?? {};
  const id = str(raw["payment_id"] ?? raw["invoice_id"] ?? raw["transaction_id"]) ?? "";
  return handleGetPayment(request, id);
}

/** Catch-all POST: any path containing "verify" verifies, everything else creates a payment. */
export function handleAnyPost(request: Request) {
  return /verify/i.test(new URL(request.url).pathname) ? handleVerifyPayment(request) : handleCreatePayment(request);
}
