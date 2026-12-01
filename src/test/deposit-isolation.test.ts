// @vitest-environment node
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { describe, expect, it } from "vitest";

describe.skipIf(process.env["BILLING_DATABASE_TEST"] !== "1")("Owner deposit isolation", () => {
  it("uses a dedicated owner gateway and rejects merchant numbers and devices", async () => {
    const url = process.env["SUPABASE_URL"], key = process.env["SUPABASE_SERVICE_ROLE_KEY"], publishable = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key || !publishable) throw new Error("Test connection unavailable");
    const session = JSON.parse(readFileSync("/root/.cache/lovable-auth/session.json", "utf8")) as { access_token: string; user_id: string; email: string };
    if (!session.email.startsWith("agent-test+")) throw new Error("Temporary test account required");
    const admin = createClient(url, key, { auth: { persistSession: false }, global: { fetch: (input, init) => { const h = new Headers(init?.headers); if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization"); h.set("apikey", key); return fetch(input, { ...init, headers: h }); } } });
    const user = createClient(url, publishable, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${session.access_token}` } } });
    const merchant = await admin.from("merchants").select("id").eq("owner_id", session.user_id).single();
    const mid = String(merchant.data?.["id"]);
    const owner = await admin.rpc("billing_owner_merchant");
    const system = String(owner.data);
    expect(system).not.toBe(mid);
    const platform = await user.from("merchants").select("id").eq("id", system);
    expect(platform.data).toHaveLength(0);
    const deposit = await user.rpc("create_wallet_deposit", { _amount: 10 });
    expect(deposit.error).toBeNull();
    const pid = String(deposit.data);
    const number = await admin.from("payment_numbers").insert({ merchant_id: mid, number: "01700000000", provider: "bkash" }).select("id").single();
    const nid = String(number.data?.["id"]);
    const device = await admin.from("devices").insert({ merchant_id: system, name: "Isolation test", secret_prefix: "test", secret_hash: crypto.randomUUID() }).select("id").single();
    const did = String(device.data?.["id"]);
    try {
      const p = await admin.from("payments").select("merchant_id,status").eq("id", pid).single();
      expect(p.data?.["merchant_id"]).toBe(system);
      expect(p.data?.["status"]).toBe("pending");
      const wrong = await admin.from("payments").update({ provider: "bkash", payment_number_id: nid, payment_number: "01700000000" }).eq("id", pid);
      expect(wrong.error?.message).toContain("ownership mismatch");
      const incoming = await admin.from("device_transactions").insert({ merchant_id: mid, device_id: did, provider: "bkash", amount: 10, trx_id: "ISOLATED123" });
      expect(incoming.error?.message).toContain("ownership mismatch");
      const visible = await user.from("devices").select("id").eq("id", did);
      expect(visible.data).toHaveLength(0);
    } finally {
      await admin.from("payment_activity").delete().eq("payment_id", pid);
      await admin.from("wallet_deposits").delete().eq("payment_id", pid);
      await admin.from("payments").delete().eq("id", pid);
      await admin.from("payment_numbers").delete().eq("id", nid);
      await admin.from("devices").delete().eq("id", did);
    }
  });
});