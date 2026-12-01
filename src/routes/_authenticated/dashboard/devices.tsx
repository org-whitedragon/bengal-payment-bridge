import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CopyButton, useMerchant } from "@/components/app/shared";
import { randomToken, sha256Hex } from "@/lib/crypto";
import { useCapacity } from "@/components/app/billing-view";

export const Route = createFileRoute("/_authenticated/dashboard/devices")({ head: () => ({ meta: [{"title": "ডিভাইস — AUTO PAY"}, {"name": "description", "content": "পেমেন্ট নোটিফিকেশন পড়ার ডিভাইস পরিচালনা করুন।"}, {"property": "og:title", "content": "ডিভাইস — AUTO PAY"}, {"property": "og:description", "content": "পেমেন্ট নোটিফিকেশন পড়ার ডিভাইস পরিচালনা করুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: Devices });

function fmt(s: string) {
  return new Date(s).toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true });
}

function Devices() {
  const canAdd = useCapacity("devices");
  const qc = useQueryClient();
  const { data: m } = useMerchant();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [shown, setShown] = useState<Record<string, string>>({});
  const devices = useQuery({ queryKey: ["devices"], queryFn: async () => (await supabase.from("devices").select("*").order("created_at", { ascending: false })).data ?? [], refetchInterval: 10000 });
  const refresh = () => qc.invalidateQueries({ queryKey: ["devices"] });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!m || !name.trim()) return;
    const key = `dev_${randomToken(40)}`;
    const { data, error } = await supabase.from("devices").insert({ merchant_id: m.id, name: name.trim(), secret_prefix: key.slice(0, 10), secret_hash: await sha256Hex(key) }).select("id").single();
    if (error) { toast.error(error.message); return; }
    setShown((s) => ({ ...s, [data.id]: key }));
    setName(""); setOpen(false); void refresh();
  }
  async function regenerate(id: string) {
    if (!confirm("Regenerate the key? The phone using the old key will be disconnected.")) return;
    const key = `dev_${randomToken(40)}`;
    const { error } = await supabase.from("devices").update({ secret_prefix: key.slice(0, 10), secret_hash: await sha256Hex(key), last_seen_at: null, active: true }).eq("id", id);
    if (error) { toast.error(error.message); return; }
    setShown((s) => ({ ...s, [id]: key })); void refresh();
  }

  return (
    <>
      <div className="mb-6 flex items-center justify-between gap-4">
        <h1 className="text-5xl font-bold tracking-tight">Devices</h1>
        <Button disabled={!canAdd} variant="outline" className="border-chart-1 text-chart-1" onClick={() => setOpen(true)}><Plus className="size-4" />Add new</Button>
      </div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {(devices.data ?? []).map((d) => {
          const online = d.last_seen_at && Date.now() - new Date(d.last_seen_at).getTime() < 15 * 60_000;
          const key = shown[d.id];
          return (
            <Card key={d.id} className="space-y-3 border-border/60 p-5">
              <div className="flex items-start justify-between gap-2">
                <p className="min-w-0 truncate text-lg font-semibold text-chart-1">{d.name}</p>
                <div className="flex shrink-0 gap-2">
                  <Button size="icon" aria-label="Regenerate key" className="bg-chart-1 text-primary-foreground hover:bg-chart-1/90" onClick={() => void regenerate(d.id)}><RefreshCw className="size-4" /></Button>
                  <Button size="icon" aria-label="Delete device" variant="destructive" onClick={async () => { if (!confirm(`Delete ${d.name}?`)) return; await supabase.from("devices").delete().eq("id", d.id); void refresh(); }}><Trash2 className="size-4" /></Button>
                </div>
              </div>
              <p className="text-sm font-semibold">Status: <Badge className={online ? "border-0 bg-success text-success-foreground" : d.last_seen_at ? "border-0 bg-warning text-warning-foreground" : "border-0 bg-muted text-muted-foreground"}>{online ? "Active" : d.last_seen_at ? "Offline" : "Waiting for phone"}</Badge></p>
              <p className="text-sm font-semibold">Last Connected: <span className="font-normal text-chart-1">{d.last_seen_at ? fmt(d.last_seen_at) : "Never"}</span></p>
              <div>
                <p className="text-sm font-semibold">Device Key:</p>
                <div className="mt-1 flex items-center gap-2"><code className="min-w-0 flex-1 break-all rounded-md border bg-background px-3 py-2 text-xs">{key ?? "**************"}</code>{key && <CopyButton value={key} />}</div>
                <p className="mt-1 text-xs text-muted-foreground">{key ? "Enter this activation key in the Android app now — it will be hidden after you leave this page." : "Device key is hidden for security. Regenerate to get a new key and disconnect the old device."}</p>
              </div>
            </Card>
          );
        })}
        {!devices.data?.length && <Card className="col-span-full border-dashed p-10 text-center text-muted-foreground">No devices yet. Add the phone that receives your bKash / Nagad / Rocket messages, then put its key in the <Link to="/dashboard/android-app" className="text-primary underline">Android app</Link>.</Card>}
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Add device</DialogTitle></DialogHeader>
          <form onSubmit={add} className="space-y-3">
            <Input autoFocus placeholder="Device name, e.g. Iqoo neo 9" value={name} onChange={(e) => setName(e.target.value)} maxLength={60} />
            <Button type="submit" className="w-full" disabled={!name.trim()}>Create activation key</Button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
