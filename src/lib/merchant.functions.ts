import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { parseMfsSms } from "./sms-parser";

async function myMerchantId(supabase: { from: (t: "merchants") => any }, userId: string): Promise<string> {
  const { data } = await supabase.from("merchants").select("id").eq("owner_id", userId).single();
  if (!data) throw new Error("Merchant not found");
  return data.id as string;
}

/** Runs a raw SMS through the exact same privacy filter + ingestion + matching pipeline as a real device (sandbox only). */
export const simulateSms = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ sender: z.string().min(1).max(40), body: z.string().min(1).max(1000) }).parse(d))
  .handler(async ({ data, context }) => {
    const merchantId = await myMerchantId(context.supabase, context.userId);
    const parsed = parseMfsSms({ sender: data.sender, body: data.body });
    if (!parsed.ok) return { accepted: false as const, reason: parsed.reason };
    const g = await import("./gateway.server");
    const ingest = await g.ingestTransaction({ merchantId, deviceId: null, tx: parsed.data, simulated: true });
    return { accepted: true as const, parsed: parsed.data, ingest };
  });

export const createTestPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ amount: z.number().positive().max(1_000_000), success_url: z.string().url().optional() }).parse(d))
  .handler(async ({ data, context }) => {
    const merchantId = await myMerchantId(context.supabase, context.userId);
    const g = await import("./gateway.server");
    const p = await g.createPayment(merchantId, "test", {
      amount: data.amount,
      invoice_id: `SIM-${Date.now().toString(36).toUpperCase()}`,
      description: "Sandbox test payment",
      success_url: data.success_url ?? null,
    });
    return { id: p.id, checkout_url: `${new URL(getRequest().url).origin}/pay/${p.id}` };
  });

export const sendTestWebhook = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const merchantId = await myMerchantId(context.supabase, context.userId);
    const g = await import("./gateway.server");
    return g.deliverWebhook(merchantId, null, "webhook.test", { message: "Test webhook from your payment gateway", at: new Date().toISOString() });
  });
