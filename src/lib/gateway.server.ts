import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { hmacSha256Hex, sha256Hex } from "./crypto";
import type { ParsedTransaction, Provider } from "./sms-parser";
import { readApiKey } from "./api-key";

export type Mode = "live" | "test";

export async function authenticateApiKey(request: Request) {
  const token = readApiKey(request.headers);
  if (!token) return null;
  const hash = await sha256Hex(token);
  const { data } = await supabaseAdmin.from("api_keys").select("id, merchant_id, mode, revoked, brand_id").eq("key_hash", hash).maybeSingle();
  if (!data || data.revoked) return null;
  if (!await gatewayEnabled(data.merchant_id, data.brand_id)) return null;
  await supabaseAdmin.from("api_keys").update({ last_used_at: new Date().toISOString() }).eq("id", data.id);
  return { merchantId: data.merchant_id, mode: data.mode as Mode, brandId: data.brand_id };
}

export async function authenticateDevice(request: Request) {
  const token = (request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? request.headers.get("x-device-secret") ?? "").trim();
  if (!token || !token.startsWith("dev_")) return null;
  const hash = await sha256Hex(token);
  const { data } = await supabaseAdmin.from("devices").select("id, merchant_id, active").eq("secret_hash", hash).maybeSingle();
  if (!data || !data.active) return null;
  const permitted = await supabaseAdmin.rpc("assert_device_enabled", { _device_id: data.id });
  if (permitted.error || !permitted.data) return null;
  await supabaseAdmin.from("devices").update({ last_seen_at: new Date().toISOString() }).eq("id", data.id);
  return { deviceId: data.id, merchantId: data.merchant_id };
}

/** Picks the next number in the pool with remaining daily capacity (auto SIM switching). */
export async function gatewayEnabled(merchantId: string, brandId: string | null = null) {
  const { data, error } = await supabaseAdmin.rpc("assert_gateway_enabled", { _merchant_id: merchantId, ...(brandId ? { _brand_id: brandId } : {}) });
  return !error && data === true;
}

export async function pickNumber(merchantId: string, provider: string, amount: number, brandId: string | null = null) {
  if (!await gatewayEnabled(merchantId, brandId)) return null;
  const today = new Date().toISOString().slice(0, 10);
  const { data } = await supabaseAdmin
    .from("payment_numbers")
    .select("*")
    .eq("merchant_id", merchantId)
    .eq("provider", provider)
    .eq("active", true)
    .order("priority", { ascending: true });
  const candidates = (data ?? [])
    // A brand uses its own numbers first, then the merchant's shared (brand-less) numbers.
    .filter((n) => n.brand_id === null || n.brand_id === brandId)
    .map((n) => ({ ...n, used: n.usage_date === today ? Number(n.used_today) : 0 }))
    .filter((n) => n.used + amount <= Number(n.daily_limit))
    .sort((a, b) => Number(b.brand_id !== null) - Number(a.brand_id !== null) || a.priority - b.priority || a.used - b.used);
  return candidates[0] ?? null;
}

export async function availableProviders(merchantId: string, amount: number, brandId: string | null = null) {
  const out: string[] = [];
  for (const p of ["bkash", "nagad", "rocket", "upay"]) if (await pickNumber(merchantId, p, amount, brandId)) out.push(p);
  return out;
}

export async function deliverWebhook(merchantId: string, paymentId: string | null, event: string, data: Record<string, unknown>) {
  const { data: m } = await supabaseAdmin.from("merchants").select("webhook_url, webhook_secret").eq("id", merchantId).single();
  if (!m?.webhook_url) return { delivered: false, reason: "no_webhook_url" };
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const payload = { id: crypto.randomUUID(), event, created: Number(timestamp), data };
  const body = JSON.stringify(payload);
  const signature = await hmacSha256Hex(m.webhook_secret, `${timestamp}.${body}`);
  let status: number | null = null;
  let text = "";
  try {
    const res = await fetch(m.webhook_url, {
      method: "POST",
      headers: { "content-type": "application/json", "x-signature": `sha256=${signature}`, "x-timestamp": timestamp, "x-event": event },
      body,
      signal: AbortSignal.timeout(8000),
    });
    status = res.status;
    text = (await res.text()).slice(0, 500);
  } catch (e) {
    text = e instanceof Error ? e.message : "request failed";
  }
  const success = status !== null && status >= 200 && status < 300;
  await supabaseAdmin.from("webhook_deliveries").insert({
    merchant_id: merchantId,
    payment_id: paymentId,
    url: m.webhook_url,
    event,
    status_code: status,
    success,
    response_body: text,
    signature: `sha256=${signature}`,
    payload: payload as never,
  });
  if (paymentId && !success) await supabaseAdmin.from("payment_activity").insert({ merchant_id: merchantId, payment_id: paymentId, event: "webhook_error", detail: status === null ? "Webhook connection failed" : `Webhook HTTP ${status}` });
  return { delivered: success, status_code: status };
}

export function publicPayment(p: Record<string, unknown>) {
  const allowed = ["id", "invoice_id", "status", "amount", "currency", "provider", "trx_id", "mode", "created_at", "paid_at", "expires_at"];
  return Object.fromEntries(allowed.filter((key) => key in p).map((key) => [key, p[key]]));
}

export async function matchAndNotify(paymentId: string) {
  const { data: deviceTrxId, error } = await supabaseAdmin.rpc("try_match_payment", { _payment_id: paymentId });
  if (error || !deviceTrxId) return { matched: false };
  const webhook = await notifyCompletedPayment(paymentId);
  return { matched: true, webhook };
}

export async function notifyCompletedPayment(paymentId: string) {
  const { data: p } = await supabaseAdmin.from("payments").select("*").eq("id", paymentId).single();
  if (!p || p.status !== "paid") return { delivered: false };
  const deposit = await supabaseAdmin.from("wallet_deposits").select("id").eq("payment_id", paymentId).maybeSingle();
  if (deposit.data) return { delivered: true };
  const { data: d } = await supabaseAdmin.from("device_transactions").select("sender").eq("matched_payment_id", paymentId).maybeSingle();
  return deliverWebhook(p.merchant_id, p.id, "payment.completed", {
    payment_id: p.id,
    invoice_id: p.invoice_id,
    status: "COMPLETED",
    amount: Number(p.amount),
    currency: p.currency,
    provider: p.provider,
    trx_id: p.trx_id,
    sender: d?.sender ?? null,
    mode: p.mode,
    paid_at: p.paid_at,
    metadata: p.metadata,
  });
}

export async function ingestTransaction(opts: { merchantId: string; deviceId: string | null; tx: ParsedTransaction; simulated: boolean }) {
  const { tx } = opts;
  const { data: row, error } = await supabaseAdmin
    .from("device_transactions")
    .insert({
      merchant_id: opts.merchantId,
      device_id: opts.deviceId,
      provider: tx.provider,
      amount: tx.amount,
      trx_id: tx.trx_id,
      sender: tx.sender,
      received_at: tx.timestamp,
      simulated: opts.simulated,
    })
    .select("id")
    .single();
  if (error) {
    if (error.code === "23505") {
      await supabaseAdmin.from("payment_activity").insert({ merchant_id: opts.merchantId, event: "duplicate_notification", trx_id: tx.trx_id });
      return { status: "duplicate" as const };
    }
    throw new Error(error.message);
  }
  // A customer may have submitted this TrxID before the SMS arrived.
  const { data: waiting } = await supabaseAdmin
    .from("payments")
    .select("id")
    .eq("merchant_id", opts.merchantId)
    .eq("provider", tx.provider)
    .eq("status", "verifying")
    .ilike("trx_id", tx.trx_id);
  for (const w of waiting ?? []) {
    const r = await matchAndNotify(w.id);
    if (r.matched) return { status: "matched" as const, payment_id: w.id, id: row.id };
  }
  return { status: "stored" as const, id: row.id };
}

export async function createPayment(
  merchantId: string,
  mode: Mode,
  input: {
    amount: number;
    invoice_id?: string | null | undefined;
    customer_name?: string | null | undefined;
    customer_phone?: string | null | undefined;
    description?: string | null | undefined;
    success_url?: string | null | undefined;
    cancel_url?: string | null | undefined;
    metadata?: Record<string, unknown> | undefined;
    link_id?: string | null | undefined;
    brand_id?: string | null | undefined;
  },
) {
  const { data, error } = await supabaseAdmin
    .from("payments")
    .insert({
      merchant_id: merchantId,
      mode,
      amount: input.amount,
      invoice_id: input.invoice_id ?? null,
      customer_name: input.customer_name ?? null,
      customer_phone: input.customer_phone ?? null,
      description: input.description ?? null,
      success_url: input.success_url ?? null,
      cancel_url: input.cancel_url ?? null,
      metadata: (input.metadata ?? {}) as never,
      link_id: input.link_id ?? null,
      brand_id: input.brand_id ?? null,
    })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  return data;
}

export async function checkoutUrl(merchantId: string, paymentId: string, origin: string, brandId: string | null = null) {
  if (brandId) {
    const { data: b } = await supabaseAdmin.from("brands").select("slug").eq("id", brandId).single();
    if (b) return `${origin}/c/${b.slug}/${paymentId}`;
  }
  const { data } = await supabaseAdmin.from("merchants").select("custom_domain").eq("id", merchantId).single();
  const base = data?.custom_domain ? `https://${data.custom_domain.replace(/^https?:\/\//, "").replace(/\/$/, "")}` : origin;
  return `${base}/pay/${paymentId}`;
}

export type { Provider };
