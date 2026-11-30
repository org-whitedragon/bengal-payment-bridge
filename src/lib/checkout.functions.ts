import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const idSchema = z.object({ id: z.string().uuid() });

async function loadPayment(id: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: p } = await supabaseAdmin.from("payments").select("*").eq("id", id).maybeSingle();
  if (!p) throw new Error("Payment not found");
  if (p.status !== "paid") {
    const { gatewayEnabled } = await import("./gateway.server");
    if (!await gatewayEnabled(p.merchant_id, p.brand_id)) throw new Error("এই গেটওয়ে সাময়িকভাবে বন্ধ আছে। সহায়তার জন্য মার্চেন্টের সঙ্গে যোগাযোগ করুন।");
  }
  if ((p.status === "pending") && new Date(p.expires_at).getTime() < Date.now()) {
    await supabaseAdmin.from("payments").update({ status: "expired" }).eq("id", id).eq("status", "pending");
    p.status = "expired";
  }
  return { p, supabaseAdmin };
}

export const getCheckout = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => idSchema.parse(d))
  .handler(async ({ data }) => {
    const { p, supabaseAdmin } = await loadPayment(data.id);
    const g = await import("./gateway.server");
    const { data: m } = await supabaseAdmin
      .from("merchants")
      .select("business_name, logo_url, primary_color, accent_color")
      .eq("id", p.merchant_id)
      .single();
    const providers = p.status === "pending" ? await g.availableProviders(p.merchant_id, Number(p.amount), p.brand_id) : [];
    const brand = p.brand_id
      ? (await supabaseAdmin.from("brands").select("name, slug, page_language, support_email, whatsapp_number, custom_css").eq("id", p.brand_id).maybeSingle()).data
      : null;
    return {
      payment: {
        id: p.id,
        amount: Number(p.amount),
        currency: p.currency,
        status: p.status,
        mode: p.mode,
        provider: p.provider,
        payment_number: p.payment_number,
        trx_id: p.trx_id,
        invoice_id: p.invoice_id,
        description: p.description,
        customer_name: p.customer_name,
        success_url: p.success_url,
        cancel_url: p.cancel_url,
        expires_at: p.expires_at,
        paid_at: p.paid_at,
      },
      merchant: m,
      brand,
      providers,
      numberType: p.payment_number_id
        ? ((await supabaseAdmin.from("payment_numbers").select("account_type").eq("id", p.payment_number_id).single()).data?.account_type ?? "send_money")
        : null,
    };
  });

export const chooseProvider = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), provider: z.enum(["bkash", "nagad", "rocket", "upay"]) }).parse(d))
  .handler(async ({ data }) => {
    const { p, supabaseAdmin } = await loadPayment(data.id);
    if (p.status !== "pending") throw new Error("This payment can no longer be changed");
    const g = await import("./gateway.server");
    const n = await g.pickNumber(p.merchant_id, data.provider, Number(p.amount), p.brand_id);
    if (!n) throw new Error("This method is temporarily unavailable. Please choose another.");
    await supabaseAdmin
      .from("payments")
      .update({ provider: data.provider, payment_number_id: n.id, payment_number: n.number })
      .eq("id", p.id);
    return { number: n.number, account_type: n.account_type };
  });

export const submitTrx = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ id: z.string().uuid(), trx_id: z.string().trim().regex(/^[A-Za-z0-9]{6,14}$/, "Invalid Transaction ID") }).parse(d),
  )
  .handler(async ({ data }) => {
    const { p, supabaseAdmin } = await loadPayment(data.id);
    if (!p.provider) throw new Error("Choose a payment method first");
    if (p.status !== "pending" && p.status !== "verifying") throw new Error(`Payment is ${p.status}`);
    const trx = data.trx_id.toUpperCase();
    const { data: used } = await supabaseAdmin
      .from("payments")
      .select("id")
      .eq("merchant_id", p.merchant_id)
      .eq("provider", p.provider)
      .ilike("trx_id", trx)
      .neq("id", p.id)
      .in("status", ["paid", "verifying"])
      .limit(1);
    if (used && used.length) throw new Error("This Transaction ID has already been used");
    await supabaseAdmin.from("payments").update({ trx_id: trx, status: "verifying" }).eq("id", p.id);
    const g = await import("./gateway.server");
    const r = await g.matchAndNotify(p.id);
    return { status: r.matched ? "paid" : "verifying" };
  });

export const getPaymentStatus = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => idSchema.parse(d))
  .handler(async ({ data }) => {
    const { p } = await loadPayment(data.id);
    if (p.status === "verifying") {
      const g = await import("./gateway.server");
      const r = await g.matchAndNotify(p.id);
      if (r.matched) return { status: "paid" };
    }
    return { status: p.status };
  });

export const getLink = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ slug: z.string().min(1).max(40) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: l } = await supabaseAdmin.from("payment_links").select("*").eq("slug", data.slug).eq("active", true).maybeSingle();
    if (!l) return null;
    const { data: m } = await supabaseAdmin.from("merchants").select("business_name, logo_url, primary_color, accent_color").eq("id", l.merchant_id).single();
    return { link: { slug: l.slug, title: l.title, description: l.description, amount: Number(l.amount), mode: l.mode }, merchant: m };
  });

export const payLink = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({ slug: z.string().min(1).max(40), customer_name: z.string().trim().max(100).optional(), customer_phone: z.string().trim().max(20).optional() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: l } = await supabaseAdmin.from("payment_links").select("*").eq("slug", data.slug).eq("active", true).maybeSingle();
    if (!l) throw new Error("Link not found");
    const g = await import("./gateway.server");
    const p = await g.createPayment(l.merchant_id, l.mode as "live" | "test", {
      amount: Number(l.amount),
      description: l.title,
      customer_name: data.customer_name ?? null,
      customer_phone: data.customer_phone ?? null,
      link_id: l.id,
      invoice_id: `LINK-${l.slug}-${Date.now().toString(36)}`,
    });
    return { id: p.id };
  });

