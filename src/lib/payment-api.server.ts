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
const json = (data: unknown, status = 200) => Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

export async function handleCreatePayment(request: Request) {
  const auth = await authenticateApiKey(request);
  if (!auth) return json({ error: "invalid_api_key" }, 401);
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ error: "invalid_payload", issues: parsed.error.issues }, 422);
  if (auth.brandId) {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: brand } = await supabaseAdmin.from("brands").select("active").eq("id", auth.brandId).single();
    if (!brand?.active) return json({ error: "brand_inactive" }, 403);
  }
  try {
    const payment = await createPayment(auth.merchantId, auth.mode, { ...parsed.data, brand_id: auth.brandId });
    const url = await checkoutUrl(auth.merchantId, payment.id, new URL(request.url).origin, auth.brandId);
    return json({ payment_id: payment.id, checkout_url: url, payment_url: url, status: payment.status, amount: Number(payment.amount), mode: payment.mode, expires_at: payment.expires_at }, 201);
  } catch {
    return json({ error: "payment_creation_failed" }, 500);
  }
}

export async function handleGetPayment(request: Request, id: string) {
  const auth = await authenticateApiKey(request);
  if (!auth) return json({ error: "invalid_api_key" }, 401);
  if (!z.uuid().safeParse(id).success) return json({ error: "not_found" }, 404);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  let query = supabaseAdmin.from("payments").select("*").eq("id", id).eq("merchant_id", auth.merchantId).eq("mode", auth.mode);
  if (auth.brandId) query = query.eq("brand_id", auth.brandId);
  const { data } = await query.maybeSingle();
  if (!data) return json({ error: "not_found" }, 404);
  return json({ ...publicPayment(data), amount: Number(data.amount), status: data.status === "paid" ? "COMPLETED" : data.status.toUpperCase() });
}