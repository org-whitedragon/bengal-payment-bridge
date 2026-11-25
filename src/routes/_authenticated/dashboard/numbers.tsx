import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bdt, PageHeader, ProviderBadge, useMerchant } from "@/components/app/shared";

export const Route = createFileRoute("/_authenticated/dashboard/numbers")({ component: Numbers });

const TYPE_LABEL: Record<string, string> = { send_money: "Send Money", cash_out: "Cash Out", payment: "Payment" };

function Numbers() {
  const qc = useQueryClient();
  const { data: m } = useMerchant();
  const [form, setForm] = useState({ provider: "bkash", number: "", account_type: "send_money", daily_limit: "25000", priority: "0" });
  const today = new Date().toISOString().slice(0, 10);
  const { data = [] } = useQuery({
    queryKey: ["numbers"],
    queryFn: async () => (await supabase.from("payment_numbers").select("*").order("provider").order("priority")).data ?? [],
    refetchInterval: 8000,
  });
  const refresh = () => qc.invalidateQueries({ queryKey: ["numbers"] });
  const add = useMutation({
    mutationFn: async () => {
      if (!m) throw new Error("No merchant");
      if (!/^01\d{9}$/.test(form.number)) throw new Error("Enter an 11-digit number starting with 01");
      const { error } = await supabase.from("payment_numbers").insert({
        merchant_id: m.id, provider: form.provider, number: form.number, account_type: form.account_type,
        daily_limit: Number(form.daily_limit), priority: Number(form.priority),
      });
      if (error) throw error;
    },
    onSuccess: () => { toast.success("Number added to pool"); setForm({ ...form, number: "" }); void refresh(); },
    onError: (e) => toast.error(e.message),
  });
  async function patch(id: string, v: { active?: boolean; used_today?: number; usage_date?: string }) {
    const { error } = await supabase.from("payment_numbers").update(v).eq("id", id);
    if (error) toast.error(error.message); else void refresh();
  }

  return (
    <>
      <PageHeader title="Number pool & SIM switcher" desc="Checkout shows the highest-priority number with daily capacity left, and rotates automatically when one hits its limit." />
      <Card>
        <CardHeader><CardTitle className="text-base">Add number</CardTitle></CardHeader>
        <CardContent>
          <form className="grid gap-3 md:grid-cols-6" onSubmit={(e) => { e.preventDefault(); add.mutate(); }}>
            <div className="space-y-1.5"><Label>Provider</Label>
              <Select value={form.provider} onValueChange={(v) => setForm({ ...form, provider: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["bkash", "nagad", "rocket", "upay"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="space-y-1.5 md:col-span-2"><Label>Number</Label><Input placeholder="01XXXXXXXXX" value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value.trim() })} /></div>
            <div className="space-y-1.5"><Label>Type</Label>
              <Select value={form.account_type} onValueChange={(v) => setForm({ ...form, account_type: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{Object.entries(TYPE_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent></Select>
            </div>
            <div className="space-y-1.5"><Label>Daily limit (৳)</Label><Input type="number" min={1} value={form.daily_limit} onChange={(e) => setForm({ ...form, daily_limit: e.target.value })} /></div>
            <div className="flex items-end gap-2"><div className="w-16 space-y-1.5"><Label>Priority</Label><Input type="number" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })} /></div><Button disabled={add.isPending}>Add</Button></div>
          </form>
        </CardContent>
      </Card>
      <div className="mt-6 grid gap-3">
        {data.map((n) => {
          const used = n.usage_date === today ? Number(n.used_today) : 0;
          const pct = Math.min(100, (used / Number(n.daily_limit)) * 100);
          const full = used >= Number(n.daily_limit);
          return (
            <Card key={n.id} className={!n.active ? "opacity-60" : ""}>
              <CardContent className="flex flex-wrap items-center gap-4 p-4">
                <ProviderBadge provider={n.provider} />
                <div className="min-w-40"><p className="font-mono font-semibold">{n.number}</p><p className="text-xs text-muted-foreground">{TYPE_LABEL[n.account_type]} · priority {n.priority}</p></div>
                <div className="min-w-56 flex-1">
                  <div className="mb-1 flex justify-between text-xs"><span>{bdt(used)} used today</span><span className={full ? "font-semibold text-destructive" : "text-muted-foreground"}>{full ? "Limit reached — rotated out" : `limit ${bdt(n.daily_limit)}`}</span></div>
                  <Progress value={pct} />
                </div>
                <div className="flex items-center gap-2 text-sm">Active <Switch checked={n.active} onCheckedChange={(v) => patch(n.id, { active: v })} /></div>
                <Button size="sm" variant="outline" onClick={() => patch(n.id, { used_today: 0, usage_date: today })}>Reset usage</Button>
                <Button size="icon" variant="ghost" aria-label="Delete number" onClick={async () => { await supabase.from("payment_numbers").delete().eq("id", n.id); void refresh(); }}><Trash2 className="size-4" /></Button>
              </CardContent>
            </Card>
          );
        })}
        {!data.length && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No numbers yet. Add at least one bKash, Nagad or Rocket number so customers can pay.</p>}
      </div>
    </>
  );
}
