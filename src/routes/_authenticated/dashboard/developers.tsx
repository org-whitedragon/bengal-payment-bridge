import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Eye, EyeOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { CopyButton, PageHeader, useMerchant, when } from "@/components/app/shared";
import { randomHex, randomToken, sha256Hex } from "@/lib/crypto";
import { sendTestWebhook } from "@/lib/merchant.functions";
import { generateApiKey } from "@/lib/api-key";
import { GatewayDetails } from "@/components/app/gateway-details";

export const Route = createFileRoute("/_authenticated/dashboard/developers")({ component: Dev, head: () => ({ meta: [
  { title: "API কী ও ওয়েবহুক — White Dragon Pay" }, { name: "description", content: "গেটওয়ের API কী, সংযোগ ঠিকানা ও পেমেন্ট ওয়েবহুক পরিচালনা করুন।" },
  { property: "og:title", content: "API ও ওয়েবহুক — White Dragon Pay" }, { property: "og:description", content: "নিরাপদ API কী ও পেমেন্ট কলব্যাক সেটিংস।" },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }) });

function Dev() {
  const qc = useQueryClient();
  const { data: m } = useMerchant();
  const [reveal, setReveal] = useState<{ title: string; value: string } | null>(null);
  const [url, setUrl] = useState("");
  const [showSecret, setShowSecret] = useState(false);
  const [devName, setDevName] = useState("");
  const testHook = useServerFn(sendTestWebhook);
  useEffect(() => { if (m) setUrl(m.webhook_url ?? ""); }, [m]);
  const keys = useQuery({ queryKey: ["keys"], queryFn: async () => (await supabase.from("api_keys").select("*").order("created_at", { ascending: false })).data ?? [] });
  const devices = useQuery({ queryKey: ["devices"], queryFn: async () => (await supabase.from("devices").select("*").order("created_at", { ascending: false })).data ?? [], refetchInterval: 10000 });

  async function newKey(mode: "live" | "test") {
    if (!m) return;
    const key = generateApiKey();
    const { error } = await supabase.from("api_keys").insert({ merchant_id: m.id, mode, key_prefix: key.slice(0, 14), key_hash: await sha256Hex(key), label: mode === "live" ? "Live key" : "Test key" });
    if (error) { toast.error(error.message); return; }
    setReveal({ title: `New ${mode} secret key`, value: key });
    void qc.invalidateQueries({ queryKey: ["keys"] });
  }
  async function newDevice() {
    if (!m || !devName.trim()) { toast.error("Give the device a name"); return; }
    const secret = `dev_${randomToken(40)}`;
    const { error } = await supabase.from("devices").insert({ merchant_id: m.id, name: devName.trim(), secret_prefix: secret.slice(0, 10), secret_hash: await sha256Hex(secret) });
    if (error) { toast.error(error.message); return; }
    setDevName("");
    setReveal({ title: "Device secret", value: secret });
    void qc.invalidateQueries({ queryKey: ["devices"] });
  }
  async function saveWebhook() {
    if (!m) return;
    if (url && !/^https?:\/\//.test(url)) { toast.error("URL must start with https://"); return; }
    const { error } = await supabase.from("merchants").update({ webhook_url: url || null }).eq("id", m.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Webhook URL saved");
    void qc.invalidateQueries({ queryKey: ["merchant"] });
  }
  async function rotate() {
    if (!m || !confirm("Rotate the webhook secret? Your server must use the new one.")) return;
    await supabase.from("merchants").update({ webhook_secret: randomHex(24) }).eq("id", m.id);
    void qc.invalidateQueries({ queryKey: ["merchant"] });
    toast.success("Secret rotated");
  }

  return (
    <>
      <PageHeader title="API keys & webhooks" desc="Credentials for your server and for the notification device" />
      <GatewayDetails />
      <div className="grid gap-6">
        <Card>
          <CardHeader className="flex-row items-start justify-between gap-4 space-y-0">
            <div><CardTitle className="text-base">Secret API keys</CardTitle><CardDescription>Test keys create sandbox payments that only match simulated notifications.</CardDescription></div>
            <div className="flex gap-2"><Button variant="outline" onClick={() => newKey("test")}>New test key</Button><Button onClick={() => newKey("live")}>New live key</Button></div>
          </CardHeader>
          <CardContent className="divide-y">
            {(keys.data ?? []).map((k) => (
              <div key={k.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                <Badge className={k.mode === "live" ? "bg-success text-success-foreground" : "bg-warning text-warning-foreground"}>{k.mode}</Badge>
                <span className="font-mono">{k.key_prefix}••••••••</span>
                <span className="text-xs text-muted-foreground">created {when(k.created_at)} · last used {when(k.last_used_at)}</span>
                <div className="ml-auto">{k.revoked ? <Badge variant="outline">Revoked</Badge> : <Button size="sm" variant="ghost" onClick={async () => { await supabase.from("api_keys").update({ revoked: true }).eq("id", k.id); void qc.invalidateQueries({ queryKey: ["keys"] }); }}>Revoke</Button>}</div>
              </div>
            ))}
            {!keys.data?.length && <p className="py-4 text-sm text-muted-foreground">No keys yet.</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Webhook / IPN</CardTitle><CardDescription>We POST <code className="font-mono">payment.completed</code> here, signed with HMAC-SHA256 over <code className="font-mono">{"{timestamp}.{body}"}</code>.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2"><Input placeholder="https://yourshop.com.bd/payment/ipn" value={url} onChange={(e) => setUrl(e.target.value)} /><Button onClick={saveWebhook}>Save</Button>
              <Button variant="outline" onClick={async () => { const r = await testHook(); r.delivered ? toast.success(`Delivered (HTTP ${r.status_code})`) : toast.error("status_code" in r ? `Failed (HTTP ${r.status_code ?? "error"})` : "Set a webhook URL first"); void qc.invalidateQueries({ queryKey: ["webhooks"] }); }}>Send test</Button></div>
            <div className="space-y-1.5"><Label>Signing secret</Label>
              <div className="flex gap-2"><Input readOnly className="font-mono" value={showSecret ? (m?.webhook_secret ?? "") : "•".repeat(32)} />
                <Button size="icon" variant="outline" aria-label="Toggle secret" onClick={() => setShowSecret(!showSecret)}>{showSecret ? <EyeOff className="size-4" /> : <Eye className="size-4" />}</Button>
                <CopyButton value={m?.webhook_secret ?? ""} /><Button variant="outline" onClick={rotate}>Rotate</Button></div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Notification devices</CardTitle><CardDescription>Phones running the forwarder app post incoming bKash/Nagad/Rocket notifications to <code className="font-mono">POST /api/v1/device/sync-sms</code> with their device secret.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2"><Input placeholder="e.g. Shop Android — SIM 1" value={devName} onChange={(e) => setDevName(e.target.value)} /><Button onClick={newDevice}>Register device</Button></div>
            <div className="divide-y">
              {(devices.data ?? []).map((d) => (
                <div key={d.id} className="flex flex-wrap items-center gap-3 py-3 text-sm">
                  <span className={`size-2 rounded-full ${d.last_seen_at && Date.now() - new Date(d.last_seen_at).getTime() < 10 * 60e3 ? "bg-success" : "bg-muted-foreground"}`} />
                  <span className="font-medium">{d.name}</span><span className="font-mono text-xs text-muted-foreground">{d.secret_prefix}••••</span>
                  <span className="text-xs text-muted-foreground">last sync {when(d.last_seen_at)}</span>
                  <Button className="ml-auto" size="icon" variant="ghost" aria-label="Remove device" onClick={async () => { await supabase.from("devices").delete().eq("id", d.id); void qc.invalidateQueries({ queryKey: ["devices"] }); }}><Trash2 className="size-4" /></Button>
                </div>
              ))}
              {!devices.data?.length && <p className="py-2 text-sm text-muted-foreground">No devices registered.</p>}
            </div>
          </CardContent>
        </Card>
      </div>
      <Dialog open={!!reveal} onOpenChange={(o) => !o && setReveal(null)}>
        <DialogContent>
          <DialogHeader><DialogTitle>{reveal?.title}</DialogTitle><DialogDescription>Copy it now — for your security it will not be shown again.</DialogDescription></DialogHeader>
          <div className="flex gap-2"><Input readOnly className="font-mono text-xs" value={reveal?.value ?? ""} /><CopyButton value={reveal?.value ?? ""} /></div>
        </DialogContent>
      </Dialog>
    </>
  );
}
