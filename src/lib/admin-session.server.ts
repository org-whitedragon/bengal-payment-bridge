import { useSession, setResponseHeader } from "@tanstack/react-start/server";
import { createHash, timingSafeEqual } from "node:crypto";
import { sha256Hex } from "./crypto";
import { ADMIN_SESSION_SECONDS } from "./admin-policy";

type AdminCookie = { token?: string; passwordVersion?: string };
export function passwordMatches(input: string, expected: string) {
  return timingSafeEqual(
    createHash("sha256").update(input).digest(),
    createHash("sha256").update(expected).digest(),
  );
}
export async function adminCookie() {
  setResponseHeader("cache-control", "no-store");
  const password = process.env["ADMIN_SESSION_SECRET"];
  if (!password || password.length < 32) throw new Error("অ্যাডমিন নিরাপত্তা সেটআপ বাকি");
  return useSession<AdminCookie>({
    password,
    name: "wdp-owner-session",
    maxAge: ADMIN_SESSION_SECONDS,
    cookie: { httpOnly: true, secure: true, sameSite: "none", path: "/" },
  });
}
export async function requireAdmin() {
  const cookie = await adminCookie();
  const expected = process.env["ADMIN_PORTAL_PASSWORD"];
  if (
    !cookie.data.token ||
    !expected ||
    cookie.data.passwordVersion !== (await sha256Hex(expected))
  )
    throw new Error("অ্যাডমিন লগইন প্রয়োজন");
  const tokenHash = await sha256Hex(cookie.data.token);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: session } = await supabaseAdmin
    .from("admin_sessions")
    .select("id, user_id")
    .eq("token_hash", tokenHash)
    .eq("revoked", false)
    .gt("expires_at", new Date().toISOString())
    .maybeSingle();
  if (!session) throw new Error("অ্যাডমিন সেশন শেষ হয়েছে");
  const { data: role } = await supabaseAdmin
    .from("user_roles")
    .select("id")
    .eq("user_id", session.user_id)
    .eq("role", "owner_admin")
    .maybeSingle();
  if (!role) throw new Error("অনুমতি নেই");
  return { supabaseAdmin, session, tokenHash, cookie };
}
