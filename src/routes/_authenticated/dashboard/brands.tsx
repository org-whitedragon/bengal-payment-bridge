import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Globe, KeyRound, Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CopyButton, useMerchant } from "@/components/app/shared";
import { randomToken, sha256Hex } from "@/lib/crypto";
import { brandSlugFromDomain } from "@/lib/brand-slug";
import { generateApiKey } from "@/lib/api-key";
import { GatewayDetails } from "@/components/app/gateway-details";
import { GATEWAY_ORIGIN } from "@/lib/gateway-integration";
import { useCapacity } from "@/components/app/billing-view";

export const Route = createFileRoute("/_authenticated/dashboard/brands")({ component: Brands, head: () => ({ meta: [
  { title: "ব্র্যান্ড ও গেটওয়ে সংযোগ — AUTO PAY" },
  { name: "description", content: "ব্র্যান্ড, API কী এবং ক্লায়েন্ট সাইটের পেমেন্ট সংযোগ পরিচালনা করুন।" },
  { property: "og:title", content: "ব্র্যান্ড — AUTO PAY" },
  { property: "og:description", content: "ক্লায়েন্টের ব্র্যান্ড ও গেটওয়ে সংযোগ পরিচালনা।" },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }) });

type Brand = Tables<"brands">;
const empty = {
  name: "", mobile_number: "", domain: "", page_design: "v1", page_language: "bn", currency: "BDT", whatsapp_number: "",
  facebook_id: "", support_email: "", charge_type: "flat", charge_amount: "0", mail_service: "on", payment_pending: "off",
  active: "on", custom_js: "", custom_css: "",
};
type Form = typeof empty;

function toForm(b: Brand): Form {
  return {
    name: b.name, mobile_number: b.mobile_number ?? "", domain: b.domain ?? "", page_design: b.page_design, page_language: b.page_language,
    currency: b.currency, whatsapp_number: b.whatsapp_number ?? "", facebook_id: b.facebook_id ?? "", support_email: b.support_email ?? "",
    charge_type: b.charge_type, charge_amount: String(b.charge_amount), mail_service: b.mail_service ? "on" : "off",
    payment_pending: b.payment_pending ? "on" : "off", active: b.active ? "on" : "off", custom_js: b.custom_js ?? "", custom_css: b.custom_css ?? "",
  };
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return <div className={className}><Label className="mb-1.5 block text-sm">{label}</Label>{children}</div>;
}
function Pick({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <Select value={value} onValueChange={onChange}>
      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
      <SelectContent>{options.map(([v, l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
    </Select>
  );
}

function Brands() {
  const canAdd = useCapacity("brands");
  const qc = useQueryClient();
  const { data: m } = useMerchant();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Brand | null>(null);
  const [form, setForm] = useState<Form>(empty);
  const [newKey, setNewKey] = useState<{ brand: string; key: string } | null>(null);
  const origin = GATEWAY_ORIGIN;

  const brands = useQuery({ queryKey: ["brands"], queryFn: async () => (await supabase.from("brands").select("*").order("created_at", { ascending: false })).data ?? [] });
  const keys = useQuery({ queryKey: ["brand-keys"], queryFn: async () => (await supabase.from("api_keys").select("id, brand_id, key_prefix, revoked, last_used_at").not("brand_id", "is", null).eq("revoked", false)).data ?? [] });
  const refresh = () => { void qc.invalidateQueries({ queryKey: ["brands"] }); void qc.invalidateQueries({ queryKey: ["brand-keys"] }); };

  async function issueKey(brandId: string, brandName: string) {
    if (!m) return;
    const key = generateApiKey();
    const { error } = await supabase.from("api_keys").insert({ merchant_id: m.id, brand_id: brandId, mode: "live", label: `${brandName} key`, key_prefix: key.slice(0, 14), key_hash: await sha256Hex(key) });
    if (error) throw error;
    const { error: revokeError } = await supabase.from("api_keys").update({ revoked: true }).eq("brand_id", brandId).neq("key_hash", await sha256Hex(key));
    if (revokeError) throw revokeError;
    setNewKey({ brand: brandName, key });
    refresh();
  }

  const save = useMutation({
    mutationFn: async () => {
      if (!m) throw new Error("No merchant");
      if (!form.name.trim()) throw new Error("Enter a brand name");
      const domain = form.domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
      if (domain && !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(domain)) throw new Error("Enter just the domain, like example.com");
      const row = {
        name: form.name.trim(), mobile_number: form.mobile_number || null, domain: domain || null, page_design: form.page_design,
        page_language: form.page_language, currency: form.currency, whatsapp_number: form.whatsapp_number || null, facebook_id: form.facebook_id || null,
        support_email: form.support_email || null, charge_type: form.charge_type, charge_amount: Number(form.charge_amount) || 0,
        mail_service: form.mail_service === "on", payment_pending: form.payment_pending === "on", active: form.active === "on",
        custom_js: form.custom_js || null, custom_css: form.custom_css || null,
      };
      if (editing) {
        const { error } = await supabase.from("brands").update(row).eq("id", editing.id);
        if (error) throw error;
        return;
      }
      let slug = brandSlugFromDomain(domain || form.name);
      const { data: taken } = await supabase.from("brands").select("id").eq("slug", slug).maybeSingle();
      if (taken) slug = `${slug}-${randomToken(4).toLowerCase()}`;
      const { data: b, error } = await supabase.from("brands").insert({ ...row, merchant_id: m.id, slug }).select("id, name").single();
      if (error) throw error;
      await issueKey(b.id, b.name);
    },
    onSuccess: () => { toast.success(editing ? "Brand updated" : "Brand created"); setOpen(false); refresh(); },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Could not save"),
  });

  const set = (k: keyof Form) => (v: string) => setForm((f) => ({ ...f, [k]: v }));
  const inp = (k: keyof Form, ph?: string) => <Input value={form[k]} placeholder={ph} onChange={(e) => set(k)(e.target.value)} />;
  const onOff: [string, string][] = [["on", "Active"], ["off", "Inactive"]];

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-5xl font-bold tracking-tight">Brands</h1>
        <Button disabled={!canAdd} variant="outline" className="border-chart-1 text-chart-1" onClick={() => { setEditing(null); setForm(empty); setOpen(true); }}><Plus className="size-4" />Add new</Button>
      </div>

      <GatewayDetails />
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {(brands.data ?? []).map((b) => {
          const k = keys.data?.find((x) => x.brand_id === b.id);
          return (
            <Card key={b.id} className="min-w-0 space-y-3 border-border/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0"><p className="truncate text-lg font-semibold text-chart-1">{b.name}</p><p className="flex items-center gap-1 text-sm text-muted-foreground"><Globe className="size-3.5" />{b.domain ?? "No domain"}</p></div>
                <div className="flex shrink-0 gap-2">
                  <Button size="icon" aria-label="Edit brand" className="bg-chart-1 text-primary-foreground hover:bg-chart-1/90" onClick={() => { setEditing(b); setForm(toForm(b)); setOpen(true); }}><Pencil className="size-4" /></Button>
                  <Button size="icon" aria-label="Delete brand" variant="destructive" onClick={async () => { if (!confirm(`Delete ${b.name}?`)) return; await supabase.from("brands").delete().eq("id", b.id); refresh(); }}><Trash2 className="size-4" /></Button>
                </div>
              </div>
              <p className="text-sm"><span className="font-semibold">Status: </span><Badge className={b.active ? "border-0 bg-success text-success-foreground" : "border-0 bg-muted text-muted-foreground"}>{b.active ? "Active" : "Inactive"}</Badge></p>
              <div><p className="text-sm font-semibold">Checkout address</p><code className="mt-1 block truncate rounded-md border bg-background px-3 py-2 text-xs">{origin}/c/{b.slug}/…</code></div>
              <div><p className="text-sm font-semibold">API Key</p>
                <div className="mt-1 flex items-center gap-2"><code className="min-w-0 flex-1 truncate rounded-md border bg-background px-3 py-2 text-xs">{k ? `${k.key_prefix}••••••••••••` : "No key"}</code>
                  <Button size="sm" variant="outline" onClick={() => { if (confirm("Generate a new key? The old key will stop working.")) void issueKey(b.id, b.name).catch((e) => toast.error(String(e))); }}><RefreshCw className="size-4" />New key</Button></div>
                <p className="mt-1 text-xs text-muted-foreground">Key is hidden after creation. Generate a new one to replace it.</p></div>
              <p className="text-xs text-muted-foreground">Charge: {b.charge_type === "flat" ? `৳${b.charge_amount}` : `${b.charge_amount}%`} · {b.page_language === "bn" ? "বাংলা" : "English"} · {b.currency}</p>
              <GatewayDetails compact brandName={b.name} />
            </Card>
          );
        })}
        {!brands.data?.length && <Card className="col-span-full border-dashed p-10 text-center text-muted-foreground">No brands yet. Click “Add new” to register your first brand and get its API key.</Card>}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader><DialogTitle className="text-xl">{editing ? "Edit Brand" : "Add Brand"}</DialogTitle></DialogHeader>
          <form className="grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
            <Field label="Brand Name">{inp("name", "Enter your brand name")}</Field>
            <Field label="Mobile Number">{inp("mobile_number", "+8801XXXXXXXXX")}</Field>
            <Field label="Domain (Just domain name)" className="sm:col-span-2">{inp("domain", "example.com")}</Field>
            <Field label="Payment Page Design"><Pick value={form.page_design} onChange={set("page_design")} options={[["v1", "Version 1"]]} /></Field>
            <Field label="Payment Page Language"><Pick value={form.page_language} onChange={set("page_language")} options={[["bn", "Bangla"], ["en", "English"]]} /></Field>
            <Field label="Currency"><Pick value={form.currency} onChange={set("currency")} options={[["BDT", "BDT (৳)"]]} /></Field>
            <Field label="WhatsApp Number">{inp("whatsapp_number", "+8801XXXXXXXXX")}</Field>
            <Field label="Facebook ID">{inp("facebook_id")}</Field>
            <Field label="Support Mail">{inp("support_email", "support@example.com")}</Field>
            <Field label="Charge type"><Pick value={form.charge_type} onChange={set("charge_type")} options={[["flat", "Flat"], ["percent", "Percentage"]]} /></Field>
            <Field label="Charge amount"><Input type="number" step="0.01" min="0" value={form.charge_amount} onChange={(e) => set("charge_amount")(e.target.value)} /></Field>
            <Field label="Mail Service"><Pick value={form.mail_service} onChange={set("mail_service")} options={onOff} /></Field>
            <Field label="Payment Pending"><Pick value={form.payment_pending} onChange={set("payment_pending")} options={[["off", "Off"], ["on", "On"]]} /></Field>
            <Field label="Status" className="sm:col-span-2"><Pick value={form.active} onChange={set("active")} options={onOff} /></Field>
            <Field label="Custom JavaScript (saved, not run on checkout yet)" className="sm:col-span-2"><Textarea rows={3} className="font-mono text-xs" value={form.custom_js} onChange={(e) => set("custom_js")(e.target.value)} /></Field>
            <Field label="Custom CSS (No <style> tag)" className="sm:col-span-2"><Textarea rows={3} className="font-mono text-xs" placeholder="body { background-color: #f0f0f0; }" value={form.custom_css} onChange={(e) => set("custom_css")(e.target.value)} /></Field>
            <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" disabled={save.isPending}>{save.isPending ? "Saving…" : editing ? "Save changes" : "Create brand"}</Button></div>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!newKey} onOpenChange={(o) => !o && setNewKey(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle className="flex items-center gap-2"><KeyRound className="size-5" />API key for {newKey?.brand}</DialogTitle></DialogHeader>
          <p className="text-sm text-muted-foreground">এখনই কী কপি করুন; পরে আর দেখা যাবে না। ক্লায়েন্টের সাইটে প্রথমবার গেটওয়ে সংযোগ করে কী নিরাপদে সংরক্ষণ করতে হবে।</p>
          <div className="flex items-center gap-2"><code className="min-w-0 flex-1 break-all rounded-md border bg-muted p-3 text-xs">{newKey?.key}</code>{newKey && <CopyButton value={newKey.key} />}</div>
          <GatewayDetails compact {...(newKey ? { brandName: newKey.brand } : {})} />
        </DialogContent>
      </Dialog>
    </>
  );
}
