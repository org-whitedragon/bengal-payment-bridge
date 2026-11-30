import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import { adminEditSchema, telegramUrl, ADMIN_SESSION_SECONDS } from "./admin-policy";

export const adminState = createServerFn({ method: "GET" }).handler(async () => {
  const { requireAdmin } = await import("./admin-session.server");
  try {
    await requireAdmin();
    return { authenticated: true };
  } catch {
    return { authenticated: false };
  }
});
export const adminLogin = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) =>
    z.object({ password: z.string().min(1).max(256) }).parse(input),
  )
  .handler(async ({ data }) => {
    const { adminCookie, passwordMatches } = await import("./admin-session.server");
    const { sha256Hex } = await import("./crypto");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const expected = process.env["ADMIN_PORTAL_PASSWORD"];
    if (!expected) return { ok: false, error: "অ্যাডমিন পাসওয়ার্ড সেটআপ বাকি" };
    const { data: permitted, error } = await supabaseAdmin.rpc("consume_admin_login", {
      _key: "owner-login-global",
    });
    if (error || !permitted)
      return { ok: false, error: "অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট পরে চেষ্টা করুন।" };
    if (!passwordMatches(data.password, expected)) return { ok: false, error: "পাসওয়ার্ড সঠিক নয়" };
    const { data: role } = await supabaseAdmin
      .from("user_roles")
      .select("user_id")
      .eq("role", "owner_admin")
      .single();
    if (!role) return { ok: false, error: "অ্যাডমিন অনুমতি পাওয়া যায়নি" };
    const cookie = await adminCookie();
    if (cookie.data.token)
      await supabaseAdmin
        .from("admin_sessions")
        .update({ revoked: true })
        .eq("token_hash", await sha256Hex(cookie.data.token));
    await cookie.clear();
    const token = crypto.randomUUID() + crypto.randomUUID();
    const { data: session, error: sessionError } = await supabaseAdmin
      .from("admin_sessions")
      .insert({
        user_id: role.user_id,
        token_hash: await sha256Hex(token),
        expires_at: new Date(Date.now() + ADMIN_SESSION_SECONDS * 1000).toISOString(),
      })
      .select("id")
      .single();
    if (sessionError || !session) throw new Error("লগইন করা যায়নি");
    await cookie.update({ token, passwordVersion: await sha256Hex(expected) });
    await supabaseAdmin
      .from("admin_audit_logs")
      .insert({ session_id: session.id, action: "login", entity_type: "admin" });
    return { ok: true, error: "" };
  });
export const adminLogout = createServerFn({ method: "POST" }).handler(async () => {
  const { requireAdmin, adminCookie } = await import("./admin-session.server");
  try {
    const { supabaseAdmin, session } = await requireAdmin();
    await supabaseAdmin.from("admin_sessions").update({ revoked: true }).eq("id", session.id);
  } catch {
    /* already locked */
  }
  await (await adminCookie()).clear();
  return { ok: true };
});
export const adminList = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) =>
    z
      .object({
        view: z.enum([
          "overview",
          "users",
          "brands",
          "transactions",
          "devices",
          "numbers",
          "keys",
          "settings",
          "audit",
        ]),
        page: z.number().int().min(0).default(0),
        search: z.string().max(100).default(""),
        status: z.string().max(20).default(""),
        mode: z.enum(["all", "live", "test"]).default("live"),
      })
      .parse(input),
  )
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    const { supabaseAdmin: db } = await requireAdmin();
    const checked = <T>(result: { data: T; error: { message: string } | null }) => {
      if (result.error) throw new Error(result.error.message);
      return result.data;
    };
    const merchants =
      checked(
        await db
          .from("merchants")
          .select(
            "id, owner_id, business_name, slug, custom_domain, match_window_minutes, created_at",
          )
          .order("created_at", { ascending: false }),
      ) ?? [];
    const controls = checked(await db.from("merchant_controls").select("*")) ?? [];
    const brandControls = checked(await db.from("brand_controls").select("*")) ?? [];
    const brands =
      checked(
        await db
          .from("brands")
          .select(
            "id, merchant_id, name, slug, domain, support_email, mobile_number, active, created_at",
          )
          .order("created_at", { ascending: false }),
      ) ?? [];
    const names = Object.fromEntries(merchants.map((m) => [m.id, m.business_name]));
    const brandNames = Object.fromEntries(brands.map((b) => [b.id, b.name]));
    const support = checked(await db.from("platform_support").select("*").single());
    const owner = checked(
      await db.from("user_roles").select("user_id").eq("role", "owner_admin").single(),
    );
    const suspended = (id: string) => controls.some((c) => c.merchant_id === id && c.suspended);
    if (data.view === "settings")
      return { rows: [], count: 0, support, merchants: [], brands: [], overview: null };
    // Summaries are computed in SQL over all records, not the currently displayed page.
    const overview = checked(await db.rpc("admin_overview"));
    if (data.view === "overview")
      return { rows: [], count: 0, support, merchants, brands, overview };
    let rows: Record<string, Json | undefined>[] = [];
    let count = 0;
    if (data.view === "users") {
      const { data: authData, error: authError } = await db.auth.admin.listUsers({
        page: data.page + 1,
        perPage: 50,
      });
      if (authError) throw new Error(authError.message);
      rows = authData.users.map((u) => {
        const m = merchants.find((x) => x.owner_id === u.id);
        return {
          id: m?.id ?? u.id,
          user_id: u.id,
          email: u.email ?? "",
          business_name: m?.business_name ?? "—",
          custom_domain: m?.custom_domain,
          match_window_minutes: m?.match_window_minutes,
          created_at: u.created_at,
          suspended: m ? suspended(m.id) : false,
          owner: u.id === owner?.user_id,
          has_merchant: Boolean(m),
          brands_count: brands.filter((b) => b.merchant_id === m?.id).length,
        };
      });
      count =
        "total" in authData && typeof authData.total === "number" ? authData.total : rows.length;
      if (data.search)
        rows = rows.filter((r) =>
          `${r["email"]} ${r["business_name"]}`.toLowerCase().includes(data.search.toLowerCase()),
        );
    } else if (data.view === "brands") {
      rows = brands.map((b) => ({
        ...b,
        merchant_name: names[b.merchant_id],
        suspended: brandControls.some((c) => c.brand_id === b.id && c.suspended),
      }));
      if (data.search)
        rows = rows.filter((r) =>
          `${r["name"]} ${r["domain"]} ${r["merchant_name"]}`
            .toLowerCase()
            .includes(data.search.toLowerCase()),
        );
      count = rows.length;
      rows = rows.slice(data.page * 50, (data.page + 1) * 50);
    } else if (data.view === "transactions") {
      let q = db
        .from("payments")
        .select(
          "id, merchant_id, brand_id, amount, mode, provider, trx_id, invoice_id, customer_name, customer_phone, status, created_at, paid_at, payment_number",
          { count: "exact" },
        )
        .order("created_at", { ascending: false });
      if (data.status) q = q.eq("status", data.status);
      if (data.mode !== "all") q = q.eq("mode", data.mode);
      if (data.search) {
        const term = data.search.replace(/[^a-zA-Z0-9 @._\-]/g, "");
        if (term)
          q = q.or(
            `trx_id.ilike.%${term}%,invoice_id.ilike.%${term}%,customer_name.ilike.%${term}%`,
          );
      }
      const result = await q.range(data.page * 50, data.page * 50 + 49);
      rows = (checked(result) ?? []).map((p) => ({
        ...p,
        merchant_name: names[p.merchant_id],
        brand_name: p.brand_id ? brandNames[p.brand_id] : "—",
      }));
      count = result.count ?? 0;
    } else if (data.view === "audit") {
      const result = await db
        .from("admin_audit_logs")
        .select("id,action,entity_type,entity_id,changes,created_at", { count: "exact" })
        .order("created_at", { ascending: false })
        .range(data.page * 50, data.page * 50 + 49);
      rows = checked(result) ?? [];
      count = result.count ?? 0;
    } else {
      const start = data.page * 50;
      const result =
        data.view === "devices"
          ? await db
              .from("devices")
              .select("id,merchant_id,name,active,last_seen_at,created_at", { count: "exact" })
              .order("created_at", { ascending: false })
              .range(start, start + 49)
          : data.view === "numbers"
            ? await db
                .from("payment_numbers")
                .select(
                  "id,merchant_id,brand_id,provider,number,daily_limit,used_today,usage_date,priority,active",
                  { count: "exact" },
                )
                .order("created_at", { ascending: false })
                .range(start, start + 49)
            : await db
                .from("api_keys")
                .select(
                  "id,merchant_id,brand_id,label,key_prefix,mode,revoked,last_used_at,created_at",
                  { count: "exact" },
                )
                .order("created_at", { ascending: false })
                .range(start, start + 49);
      if (result.error) throw new Error(result.error.message);
      rows = (result.data ?? []).map((p) => ({ ...p, merchant_name: names[p.merchant_id] }));
      count = result.count ?? 0;
      if (data.search)
        rows = rows.filter((r) =>
          Object.values(r).some((v) => String(v).toLowerCase().includes(data.search.toLowerCase())),
        );
    }
    return { rows, count, support, merchants, brands, overview };
  });
export const adminUpdate = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => adminEditSchema.parse(input))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    const { supabaseAdmin, tokenHash } = await requireAdmin();
    const { error } = await supabaseAdmin.rpc("admin_edit", {
      _token_hash: tokenHash,
      _entity: data.entity,
      _id: data.id,
      _patch: data.patch,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
export const adminSaveSupport = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ telegram: z.string().max(200) }).parse(input))
  .handler(async ({ data }) => {
    const { requireAdmin } = await import("./admin-session.server");
    const { supabaseAdmin, tokenHash } = await requireAdmin();
    const { error } = await supabaseAdmin.rpc("admin_set_support", {
      _token_hash: tokenHash,
      _url: telegramUrl(data.telegram),
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });
