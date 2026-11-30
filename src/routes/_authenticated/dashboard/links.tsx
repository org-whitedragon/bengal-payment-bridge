import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { bdt, CopyButton, PageHeader, useMerchant } from "@/components/app/shared";

export const Route = createFileRoute("/_authenticated/dashboard/links")({ head: () => ({ meta: [{"title": "পেমেন্ট লিংক — White Dragon Pay"}, {"name": "description", "content": "কাস্টমারদের জন্য পেমেন্ট লিংক তৈরি ও পরিচালনা করুন।"}, {"property": "og:title", "content": "পেমেন্ট লিংক — White Dragon Pay"}, {"property": "og:description", "content": "কাস্টমারদের জন্য পেমেন্ট লিংক তৈরি ও পরিচালনা করুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: Links });

function Links() {
  const qc = useQueryClient();
  const { data: m } = useMerchant();
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [test, setTest] = useState(false);
  const { data = [] } = useQuery({ queryKey: ["links"], queryFn: async () => (await supabase.from("payment_links").select("*").order("created_at", { ascending: false })).data ?? [] });
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!m) return;
    const { error } = await supabase.from("payment_links").insert({ merchant_id: m.id, title, amount: Number(amount), mode: test ? "test" : "live" });
    if (error) { toast.error(error.message); return; }
    toast.success("Payment link created");
    setTitle(""); setAmount("");
    void qc.invalidateQueries({ queryKey: ["links"] });
  }
  return (
    <>
      <PageHeader title="Payment links" desc="Share a link on Facebook, WhatsApp or SMS — no code needed." />
      <Card>
        <CardHeader><CardTitle className="text-base">New link</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={create} className="grid items-end gap-3 md:grid-cols-[2fr_1fr_auto_auto]">
            <div className="space-y-1.5"><Label>Title</Label><Input required placeholder="Eid Panjabi — Size L" value={title} onChange={(e) => setTitle(e.target.value)} /></div>
            <div className="space-y-1.5"><Label>Amount (৳)</Label><Input required type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} /></div>
            <div className="flex h-9 items-center gap-2 text-sm"><Switch checked={test} onCheckedChange={setTest} />Test mode</div>
            <Button>Create link</Button>
          </form>
        </CardContent>
      </Card>
      <div className="mt-6 grid gap-3">
        {data.map((l) => {
          const url = `${m?.custom_domain ? `https://${m.custom_domain}` : origin}/l/${l.slug}`;
          return (
            <Card key={l.id}>
              <CardContent className="flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-0 flex-1"><p className="font-semibold">{l.title} {l.mode === "test" && <Badge variant="outline">TEST</Badge>}</p><p className="truncate font-mono text-xs text-muted-foreground">{url}</p></div>
                <span className="font-mono font-semibold">{bdt(l.amount)}</span>
                <Switch checked={l.active} onCheckedChange={async (v) => { await supabase.from("payment_links").update({ active: v }).eq("id", l.id); void qc.invalidateQueries({ queryKey: ["links"] }); }} />
                <CopyButton value={url} label="Copy" />
                <Button asChild size="sm" variant="ghost"><a href={`/l/${l.slug}`} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /></a></Button>
              </CardContent>
            </Card>
          );
        })}
        {!data.length && <p className="rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">No links yet.</p>}
      </div>
    </>
  );
}
