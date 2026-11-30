import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { CheckCircle2, ExternalLink, Play, ShieldAlert, XCircle } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bdt, PageHeader, ProviderBadge, StatusBadge, when } from "@/components/app/shared";
import { createTestPayment, simulateSms } from "@/lib/merchant.functions";
import { chooseProvider, getPaymentStatus, submitTrx } from "@/lib/checkout.functions";
import { sampleSms, type Provider } from "@/lib/sms-parser";
import { randomTrxId } from "@/lib/crypto";

export const Route = createFileRoute("/_authenticated/dashboard/simulator")({ head: () => ({ meta: [{"title": "পেমেন্ট সিমুলেটর — White Dragon Pay"}, {"name": "description", "content": "পরীক্ষামূলক পেমেন্টের নোটিফিকেশন ও ম্যাচিং যাচাই করুন।"}, {"property": "og:title", "content": "পেমেন্ট সিমুলেটর — White Dragon Pay"}, {"property": "og:description", "content": "পরীক্ষামূলক পেমেন্টের নোটিফিকেশন ও ম্যাচিং যাচাই করুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: Sim });

type Step = { label: string; ok: boolean | null; detail?: string };

function Sim() {
  const qc = useQueryClient();
  const sim = useServerFn(simulateSms);
  const mkPay = useServerFn(createTestPayment);
  const choose = useServerFn(chooseProvider);
  const submit = useServerFn(submitTrx);
  const status = useServerFn(getPaymentStatus);
  const [provider, setProvider] = useState<Provider>("bkash");
  const [amount, setAmount] = useState("500");
  const [steps, setSteps] = useState<Step[]>([]);
  const [running, setRunning] = useState(false);
  const [smsSender, setSmsSender] = useState("bKash");
  const [smsBody, setSmsBody] = useState(() => sampleSms("bkash", 500, randomTrxId("bkash"), "01712345678").body);
  const [verdict, setVerdict] = useState<string | null>(null);

  const recent = useQuery({
    queryKey: ["payments", "test-recent"],
    queryFn: async () => (await supabase.from("payments").select("*").eq("mode", "test").order("created_at", { ascending: false }).limit(8)).data ?? [],
    refetchInterval: 3000,
  });
  const hooks = useQuery({ queryKey: ["webhooks"], queryFn: async () => (await supabase.from("webhook_deliveries").select("*").order("created_at", { ascending: false }).limit(5)).data ?? [], refetchInterval: 3000 });

  async function runE2E() {
    setRunning(true);
    const log: Step[] = [];
    const push = (s: Step) => { log.push(s); setSteps([...log]); };
    try {
      const amt = Number(amount);
      const p = await mkPay({ data: { amount: amt } });
      push({ label: "Merchant creates test payment", ok: true, detail: `${p.id.slice(0, 8)} · ${bdt(amt)}` });
      const n = await choose({ data: { id: p.id, provider } });
      push({ label: "Customer picks provider → number assigned from pool", ok: true, detail: `${n.number} (${n.account_type.replace("_", " ")})` });
      const trx = randomTrxId(provider);
      await submit({ data: { id: p.id, trx_id: trx } });
      push({ label: "Customer submits TrxID", ok: true, detail: trx });
      const s = sampleSms(provider, amt, trx, "01712345678");
      const r = await sim({ data: s });
      push({ label: "Device notification ingested", ok: r.accepted, detail: r.accepted ? `parsed ${r.parsed.provider} ${bdt(r.parsed.amount)} · ${r.ingest.status}` : r.reason });
      const st = await status({ data: { id: p.id } });
      push({ label: "Auto-match → payment COMPLETED", ok: st.status === "paid", detail: st.status });
      const replay = await sim({ data: s });
      push({ label: "Replay attack (same SMS again) blocked", ok: replay.accepted && replay.ingest.status === "duplicate", detail: replay.accepted ? replay.ingest.status : replay.reason });
      const { data: wh } = await supabase.from("webhook_deliveries").select("*").eq("payment_id", p.id).maybeSingle();
      push({ label: "Signed webhook delivered", ok: wh ? wh.success : null, detail: wh ? `HTTP ${wh.status_code ?? "error"} · ${wh.signature?.slice(0, 22)}…` : "No webhook URL set — add one in API & webhooks" });
    } catch (e) {
      push({ label: "Error", ok: false, detail: e instanceof Error ? e.message : String(e) });
    } finally {
      setRunning(false);
      void qc.invalidateQueries();
    }
  }

  function loadTemplate(kind: Provider | "otp" | "personal") {
    setVerdict(null);
    if (kind === "otp") { setSmsSender("bKash"); setSmsBody("Your bKash verification code is 482913. Never share this OTP with anyone."); return; }
    if (kind === "personal") { setSmsSender("+8801819000000"); setSmsBody("Bhai, received the parcel. Will send Tk 500 tonight."); return; }
    const s = sampleSms(kind, Number(amount) || 500, randomTrxId(kind), "01712345678");
    setSmsSender(s.sender); setSmsBody(s.body);
  }
  async function sendRaw() {
    const r = await sim({ data: { sender: smsSender, body: smsBody } });
    setVerdict(r.accepted ? `Accepted → ${r.parsed.provider} ${bdt(r.parsed.amount)} TrxID ${r.parsed.trx_id} · ${r.ingest.status}` : `Rejected: ${r.reason.replace(/_/g, " ")}`);
    if (r.accepted) toast.success("Notification ingested"); else toast.error("Rejected by privacy filter");
    void qc.invalidateQueries();
  }

  return (
    <>
      <PageHeader title="Sandbox simulator" desc="Test the full flow with fake bKash / Nagad / Rocket notifications. Sandbox payments never touch your live balance." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">One-click end-to-end test</CardTitle><CardDescription>Needs at least one active number for the chosen provider in your <Link to="/dashboard/numbers" className="underline">number pool</Link>.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Provider</Label><Select value={provider} onValueChange={(v) => setProvider(v as Provider)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{["bkash", "nagad", "rocket"].map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent></Select></div>
              <div className="space-y-1.5"><Label>Amount (৳)</Label><Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            </div>
            <Button className="w-full" onClick={runE2E} disabled={running}><Play /> {running ? "Running…" : "Run full test"}</Button>
            <ol className="space-y-2">
              {steps.map((s, i) => (
                <li key={i} className="flex gap-3 rounded-lg border p-3 text-sm">
                  {s.ok === true ? <CheckCircle2 className="size-5 shrink-0 text-success" /> : s.ok === false ? <XCircle className="size-5 shrink-0 text-destructive" /> : <ShieldAlert className="size-5 shrink-0 text-warning" />}
                  <div><p className="font-medium">{s.label}</p>{s.detail && <p className="font-mono text-xs text-muted-foreground">{s.detail}</p>}</div>
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">SMS composer</CardTitle><CardDescription>Send any message through the same filter a real device uses.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {(["bkash", "nagad", "rocket"] as const).map((p) => <Button key={p} size="sm" variant="outline" onClick={() => loadTemplate(p)}>{p} payment</Button>)}
              <Button size="sm" variant="outline" onClick={() => loadTemplate("otp")}>OTP message</Button>
              <Button size="sm" variant="outline" onClick={() => loadTemplate("personal")}>Personal SMS</Button>
            </div>
            <div className="space-y-1.5"><Label>Sender</Label><Input value={smsSender} onChange={(e) => setSmsSender(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Message</Label><Textarea rows={5} className="font-mono text-xs" value={smsBody} onChange={(e) => setSmsBody(e.target.value)} /></div>
            <Button onClick={sendRaw} variant="secondary" className="w-full">Send to ingestion engine</Button>
            {verdict && <p className={`rounded-lg p-3 font-mono text-xs ${verdict.startsWith("Accepted") ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"}`}>{verdict}</p>}
            <p className="text-xs text-muted-foreground">Tip: open a test payment below, pay with the TrxID shown in a template, then send that template here to watch the checkout confirm live.</p>
          </CardContent>
        </Card>
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle className="text-base">Recent sandbox payments</CardTitle>
            <Button size="sm" variant="outline" onClick={async () => { const p = await mkPay({ data: { amount: Number(amount) || 500 } }); window.open(p.checkout_url, "_blank"); void qc.invalidateQueries(); }}>Open new test checkout <ExternalLink /></Button></CardHeader>
          <CardContent className="divide-y">
            {(recent.data ?? []).map((p) => (
              <a key={p.id} href={`/pay/${p.id}`} target="_blank" rel="noreferrer" className="flex items-center gap-3 py-2.5 text-sm hover:bg-muted/50">
                <span className="w-24 truncate font-mono text-xs">{p.invoice_id}</span><ProviderBadge provider={p.provider} /><span className="font-mono text-xs">{p.trx_id ?? "—"}</span><span className="ml-auto font-mono">{bdt(p.amount)}</span><StatusBadge status={p.status} />
              </a>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Latest webhook deliveries</CardTitle></CardHeader>
          <CardContent className="divide-y">
            {(hooks.data ?? []).map((h) => (
              <div key={h.id} className="flex items-center gap-3 py-2.5 text-xs"><span className="font-mono">{h.event}</span><span className="text-muted-foreground">{when(h.created_at)}</span><span className={`ml-auto font-mono ${h.success ? "text-success" : "text-destructive"}`}>HTTP {h.status_code ?? "ERR"}</span></div>
            ))}
            {!hooks.data?.length && <p className="py-3 text-sm text-muted-foreground">None yet. Tip: use a free request-inspector URL as your webhook to see payloads.</p>}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
