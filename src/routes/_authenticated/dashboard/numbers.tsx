import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bdt, PROVIDER_META, useMerchant } from "@/components/app/shared";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/_authenticated/dashboard/numbers")({ head: () => ({ meta: [{"title": "মোবাইল ব্যাংকিং — White Dragon Pay"}, {"name": "description", "content": "ব্র্যান্ডের পেমেন্ট নম্বর ও দৈনিক সীমা পরিচালনা করুন।"}, {"property": "og:title", "content": "মোবাইল ব্যাংকিং — White Dragon Pay"}, {"property": "og:description", "content": "ব্র্যান্ডের পেমেন্ট নম্বর ও দৈনিক সীমা পরিচালনা করুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: MobileBanking });

const PROVIDERS = ["bkash", "nagad", "rocket", "upay"] as const;
const TYPES = [
  { key: "send_money", title: "Personal", hint: "Customers use Send Money" },
  { key: "cash_out", title: "Agent", hint: "Customers use Cash Out" },
  { key: "payment", title: "Merchant", hint: "Customers use Make Payment" },
] as const;
const SHARED = "shared";

function TypeCard({ provider, type, rows, brandId, onChange }: { provider: string; type: (typeof TYPES)[number]; rows: Tables<"payment_numbers">[]; brandId: string | null; onChange: () => void }) {
  const { data: m } = useMerchant();
  const [num, setNum] = useState("");
  const [limit, setLimit] = useState("25000");
  const today = new Date().toISOString().slice(0, 10);
  const on = rows.some((r) => r.active);
  const label = PROVIDER_META[provider]?.label ?? provider;

  async function toggle(v: boolean) {
    if (!rows.length) { toast.error("Add a number first"); return; }
    await supabase.from("payment_numbers").update({ active: v }).in("id", rows.map((r) => r.id));
    onChange();
  }
  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!m) return;
    if (!/^01\d{9}$/.test(num)) { toast.error("Enter an 11-digit number starting with 01"); return; }
    const { error } = await supabase.from("payment_numbers").insert({ merchant_id: m.id, brand_id: brandId, provider, number: num, account_type: type.key, daily_limit: Number(limit) || 25000, priority: rows.length });
    if (error) { toast.error(error.message); return; }
    toast.success("Saved"); setNum(""); onChange();
  }

  return (
    <Card className={cn("overflow-hidden border-border/60 p-0 transition-opacity", !on && rows.length > 0 && "opacity-70")}>
      <div className="flex items-center justify-between border-b px-5 py-4">
        <div className="flex items-center gap-3"><span className={cn("grid size-8 place-items-center rounded-md text-xs font-bold", PROVIDER_META[provider]?.cls)}>{label.slice(0, 1)}</span><span className="font-semibold">{label} {type.title}</span></div>
        <Switch checked={on} onCheckedChange={(v) => void toggle(v)} aria-label={`${label} ${type.title} on or off`} />
      </div>
      <div className="space-y-4 p-5">
        {rows.map((r) => {
          const used = r.usage_date === today ? Number(r.used_today) : 0;
          return (
            <div key={r.id} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2"><span className="font-mono">{r.number}</span>
                <Button size="icon" variant="ghost" aria-label="Remove number" onClick={async () => { await supabase.from("payment_numbers").delete().eq("id", r.id); onChange(); }}><Trash2 className="size-4" /></Button></div>
              <Progress value={Math.min(100, (used / Number(r.daily_limit)) * 100)} />
              <p className="text-xs text-muted-foreground">{bdt(used)} of {bdt(r.daily_limit)} today{used >= Number(r.daily_limit) && " · limit reached, next number is used"}</p>
            </div>
          );
        })}
        <form onSubmit={add} className="space-y-3">
          <div><Label className="mb-1.5 block">{rows.length ? `Add another ${type.title.toLowerCase()} number` : `${type.title} ${label} number`}</Label><Input placeholder="01XXXXXXXXX" value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, ""))} maxLength={11} /></div>
          <div><Label className="mb-1.5 block">Daily limit (৳)</Label><Input type="number" min="100" value={limit} onChange={(e) => setLimit(e.target.value)} /></div>
          <p className="text-xs text-muted-foreground">{type.hint}. With several numbers, the next one is used automatically when one reaches its daily limit.</p>
          <Button type="submit" className="w-full bg-chart-1 text-primary-foreground hover:bg-chart-1/90">Save Change</Button>
        </form>
      </div>
    </Card>
  );
}

function MobileBanking() {
  const qc = useQueryClient();
  const [provider, setProvider] = useState<string>("bkash");
  const [brand, setBrand] = useState<string>(SHARED);
  const brands = useQuery({ queryKey: ["brands"], queryFn: async () => (await supabase.from("brands").select("*").order("created_at", { ascending: false })).data ?? [] });
  const { data = [] } = useQuery({ queryKey: ["numbers"], queryFn: async () => (await supabase.from("payment_numbers").select("*").order("priority")).data ?? [], refetchInterval: 8000 });
  const brandId = brand === SHARED ? null : brand;
  const rows = data.filter((r) => r.provider === provider && r.brand_id === brandId);

  return (
    <Card className="border-border/60 p-5">
      <div className="flex flex-wrap gap-2">
        {PROVIDERS.map((p) => (
          <button key={p} onClick={() => setProvider(p)} className={cn("rounded-md px-4 py-2 text-sm font-medium transition-colors", provider === p ? "bg-chart-1 text-primary-foreground" : "text-chart-1 hover:bg-muted")}>{PROVIDER_META[p]?.label}</button>
        ))}
      </div>
      <Select value={brand} onValueChange={setBrand}>
        <SelectTrigger className="mt-4 w-full justify-center bg-card text-center font-medium"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value={SHARED}>All brands (shared numbers)</SelectItem>
          {(brands.data ?? []).map((b) => <SelectItem key={b.id} value={b.id}>{b.name}</SelectItem>)}
        </SelectContent>
      </Select>
      <p className="mt-2 text-xs text-muted-foreground">A brand uses its own numbers first, then the shared numbers.</p>
      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {TYPES.map((t) => <TypeCard key={t.key} provider={provider} type={t} brandId={brandId} rows={rows.filter((r) => r.account_type === t.key)} onChange={() => void qc.invalidateQueries({ queryKey: ["numbers"] })} />)}
      </div>
    </Card>
  );
}
