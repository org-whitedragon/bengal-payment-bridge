import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { billingStateSchema, depositsSchema, planSchema, reviewSchema } from "./billing-policy";

export const getBilling = createServerFn({ method: "GET" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const [state, plans, deposits, ledger] = await Promise.all([
    context.supabase.rpc("billing_state"),
    context.supabase.from("subscription_plans").select("*").order("price"),
    context.supabase.rpc("my_wallet_deposits"),
    context.supabase.from("subscription_wallet_ledger").select("*").order("created_at", { ascending: false }).limit(100),
  ]);
  for (const result of [state, plans, deposits, ledger]) if (result.error) throw new Error(result.error.message);
  return { state: billingStateSchema.parse(state.data), plans: plans.data ?? [], deposits: depositsSchema.parse(deposits.data), ledger: ledger.data ?? [] };
});
export const buyPlan = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d: unknown) => z.object({ id: z.string().uuid() }).parse(d)).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("purchase_subscription", { _plan_id: data.id });
  if (result.error) throw new Error(result.error.message);
  return { expires_at: result.data };
});
export const addFunds = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d: unknown) => z.object({ amount: z.number().positive().max(1000000) }).parse(d)).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("create_wallet_deposit", { _amount: data.amount });
  if (result.error || !result.data) throw new Error(result.error?.message ?? "ডিপোজিট করা যায়নি");
  const origin = new URL(getRequest().url).origin;
  const returned = await context.supabase.rpc("set_deposit_return", { _payment_id: result.data, _origin: origin });
  if (returned.error) throw new Error(returned.error.message);
  return { id: result.data };
});
export const reviewMerchantPayment = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).inputValidator((d: unknown) => reviewSchema.parse(d)).handler(async ({ data, context }) => {
  const result = await context.supabase.rpc("review_gateway_payment", { _payment_id: data.id, _approve: data.approve, _note: data.note });
  if (result.error) throw new Error(result.error.message.includes("duplicate key") ? "এই TrxID আগে অনুমোদিত হয়েছে" : result.error.message);
  if (data.approve) {
    const { notifyCompletedPayment } = await import("./gateway.server");
    await notifyCompletedPayment(data.id);
  }
  return { ok: true };
});
export const getOwnerBilling = createServerFn({ method: "GET" }).handler(async () => {
  const { requireAdmin } = await import("./admin-session.server");
  const { supabaseAdmin: db } = await requireAdmin();
  const owner = await db.rpc("billing_owner_merchant");
  if (owner.error || !owner.data) throw new Error("Owner gateway unavailable");
  const [plans, merchants, wallets, subscriptions, controls, deposits, numbers, devices, logs, payments] = await Promise.all([
    db.from("subscription_plans").select("*").order("price"),
    db.from("merchants").select("id,business_name,owner_id"),
    db.from("subscription_wallets").select("*"),
    db.from("merchant_subscriptions").select("*"),
    db.from("merchant_controls").select("*"),
    db.from("wallet_deposits").select("*, payments(id,status,trx_id,provider,review_reason,submission_count,paid_at)").order("created_at", { ascending: false }).limit(500),
    db.from("payment_numbers").select("*").eq("merchant_id", owner.data).is("brand_id", null),
    db.from("devices").select("id,name,active,last_seen_at,created_at").eq("merchant_id", owner.data),
    db.from("payment_activity").select("*").order("created_at", { ascending: false }).limit(500),
    db.from("payments").select("id,merchant_id,invoice_id,amount,status,trx_id,provider,review_reason,submission_count,created_at").order("created_at", { ascending: false }).limit(500),
  ]);
  for (const r of [plans, merchants, wallets, subscriptions, controls, deposits, numbers, devices, logs, payments]) if (r.error) throw new Error(r.error.message);
  const beneficiary = new Map((deposits.data ?? []).map(d => [d.payment_id, d.merchant_id]));
  return { plans: plans.data ?? [], merchants: (merchants.data ?? []).map(m => ({ ...m, balance: wallets.data?.find(w => w.merchant_id === m.id)?.balance ?? 0, subscription: subscriptions.data?.find(s => s.merchant_id === m.id) ?? null, free_pass: controls.data?.find(c => c.merchant_id === m.id)?.free_pass ?? false })), deposits: deposits.data ?? [], numbers: numbers.data ?? [], devices: devices.data ?? [], logs: (logs.data ?? []).map(l => ({ ...l, merchant_id: l.payment_id ? beneficiary.get(l.payment_id) ?? l.merchant_id : l.merchant_id })), payments: (payments.data ?? []).map(p => ({ ...p, merchant_id: beneficiary.get(p.id) ?? p.merchant_id })) };
});
const ownerActionSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("plan"), id: z.string().uuid().nullable(), payload: planSchema }),
  z.object({ action: z.literal("archive_plan"), id: z.string().uuid(), payload: z.object({}) }),
  z.object({ action: z.literal("free_pass"), id: z.string().uuid(), payload: z.object({ enabled: z.boolean() }) }),
  z.object({ action: z.literal("credit"), id: z.string().uuid(), payload: z.object({ amount: z.number().positive().max(1000000), note: z.string().trim().min(3).max(200) }) }),
  z.object({ action: z.literal("number"), id: z.string().uuid().nullable(), payload: z.object({ provider: z.enum(["bkash", "nagad", "rocket"]), number: z.string().regex(/^01\d{9}$/), account_type: z.enum(["send_money", "cash_out"]), daily_limit: z.number().positive().max(10000000), active: z.boolean() }) }),
]);
export type OwnerBillingInput = z.infer<typeof ownerActionSchema>;
export const ownerBillingAction = createServerFn({ method: "POST" }).inputValidator((d: unknown) => ownerActionSchema.parse(d)).handler(async ({ data }) => {
  const { requireAdmin } = await import("./admin-session.server");
  const { supabaseAdmin, tokenHash } = await requireAdmin();
  const result = data.id === null
    ? await supabaseAdmin.rpc("billing_create_action", { _token: tokenHash, _action: data.action, _data: data.payload })
    : await supabaseAdmin.rpc("billing_admin_action", { _token: tokenHash, _action: data.action, _id: data.id, _data: data.payload });
  if (result.error) throw new Error(result.error.message);
  return { ok: true };
});
export const reviewOwnerPayment = createServerFn({ method: "POST" }).inputValidator((d: unknown) => reviewSchema.parse(d)).handler(async ({ data }) => {
  const { requireAdmin } = await import("./admin-session.server");
  const { supabaseAdmin, tokenHash } = await requireAdmin();
  const result = await supabaseAdmin.rpc("review_gateway_payment", { _payment_id: data.id, _approve: data.approve, _note: data.note, _token: tokenHash });
  if (result.error) throw new Error(result.error.message.includes("duplicate key") ? "এই TrxID আগে অনুমোদিত হয়েছে" : result.error.message);
  if (data.approve) { const { notifyCompletedPayment } = await import("./gateway.server"); await notifyCompletedPayment(data.id); }
  return { ok: true };
});
export const createOwnerDevice = createServerFn({ method: "POST" }).inputValidator((d: unknown) => z.object({ name: z.string().trim().min(1).max(60) }).parse(d)).handler(async ({ data }) => {
  const { requireAdmin } = await import("./admin-session.server");
  const { supabaseAdmin, tokenHash } = await requireAdmin();
  const { randomToken, sha256Hex } = await import("./crypto");
  const key = `dev_${randomToken(40)}`;
  const result = await supabaseAdmin.rpc("owner_deposit_device", { _token: tokenHash, _name: data.name, _prefix: key.slice(0, 10), _hash: await sha256Hex(key) });
  if (result.error) throw new Error(result.error.message);
  return { key };
});