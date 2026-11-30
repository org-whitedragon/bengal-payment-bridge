import { createFileRoute } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader, useMerchant } from "@/components/app/shared";

export const Route = createFileRoute("/_authenticated/dashboard/branding")({ head: () => ({ meta: [{"title": "চেকআউট ব্র্যান্ডিং — White Dragon Pay"}, {"name": "description", "content": "ব্যবসার নাম, লোগো ও চেকআউটের থিম পরিচালনা করুন।"}, {"property": "og:title", "content": "চেকআউট ব্র্যান্ডিং — White Dragon Pay"}, {"property": "og:description", "content": "ব্যবসার নাম, লোগো ও চেকআউটের থিম পরিচালনা করুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: Branding });

function Branding() {
  const { data: m } = useMerchant();
  const qc = useQueryClient();
  const [f, setF] = useState({ business_name: "", logo_url: "", primary_color: "#E2136E", accent_color: "#0F172A", custom_domain: "", match_window_minutes: 30 });
  useEffect(() => {
    if (m) setF({ business_name: m.business_name, logo_url: m.logo_url ?? "", primary_color: m.primary_color, accent_color: m.accent_color, custom_domain: m.custom_domain ?? "", match_window_minutes: m.match_window_minutes });
  }, [m]);
  async function save() {
    if (!m) return;
    const domain = f.custom_domain.trim().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    const { error } = await supabase.from("merchants").update({ ...f, logo_url: f.logo_url || null, custom_domain: domain || null }).eq("id", m.id);
    if (error) { toast.error(error.message); return; }
    toast.success("Branding saved — checkout updated");
    void qc.invalidateQueries({ queryKey: ["merchant"] });
  }
  return (
    <>
      <PageHeader title="Checkout branding" desc="Your customers see your brand, not ours."><Button onClick={save}>Save changes</Button></PageHeader>
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle className="text-base">Brand</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5"><Label>Business name</Label><Input value={f.business_name} onChange={(e) => setF({ ...f, business_name: e.target.value })} /></div>
            <div className="space-y-1.5"><Label>Logo URL</Label><Input placeholder="https://…/logo.png" value={f.logo_url} onChange={(e) => setF({ ...f, logo_url: e.target.value })} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Primary colour</Label><div className="flex gap-2"><input type="color" className="h-9 w-12 rounded border" value={f.primary_color} onChange={(e) => setF({ ...f, primary_color: e.target.value })} /><Input value={f.primary_color} onChange={(e) => setF({ ...f, primary_color: e.target.value })} /></div></div>
              <div className="space-y-1.5"><Label>Accent colour</Label><div className="flex gap-2"><input type="color" className="h-9 w-12 rounded border" value={f.accent_color} onChange={(e) => setF({ ...f, accent_color: e.target.value })} /><Input value={f.accent_color} onChange={(e) => setF({ ...f, accent_color: e.target.value })} /></div></div>
            </div>
            <div className="space-y-1.5"><Label>Custom checkout domain</Label><Input placeholder="pay.yourshop.com.bd" value={f.custom_domain} onChange={(e) => setF({ ...f, custom_domain: e.target.value })} />
              <p className="text-xs text-muted-foreground">Checkout and link URLs will use this domain. Point a CNAME record for it at this app's published address and connect the domain in the project's domain settings.</p></div>
            <div className="space-y-1.5"><Label>Matching window (minutes)</Label><Input type="number" min={1} max={1440} value={f.match_window_minutes} onChange={(e) => setF({ ...f, match_window_minutes: Number(e.target.value) })} />
              <p className="text-xs text-muted-foreground">How far back a device notification may be received before the payment was created and still match.</p></div>
          </CardContent>
        </Card>
        <div>
          <p className="mb-2 text-sm font-medium text-muted-foreground">Live preview</p>
          <div className="overflow-hidden rounded-2xl border bg-card shadow-lg">
            <div className="flex items-center gap-3 p-5" style={{ background: f.accent_color, color: "#fff" }}>
              {f.logo_url ? <img src={f.logo_url} alt="" className="size-10 rounded-lg bg-card object-contain" /> : <div className="grid size-10 place-items-center rounded-lg font-bold" style={{ background: f.primary_color }}>{f.business_name.slice(0, 1)}</div>}
              <div><p className="font-semibold">{f.business_name}</p><p className="text-xs opacity-70">Secure checkout</p></div>
            </div>
            <div className="p-5">
              <p className="text-sm text-muted-foreground">Amount to pay</p><p className="text-3xl font-bold">৳1,250</p>
              <button className="mt-5 w-full rounded-lg py-3 font-semibold" style={{ background: f.primary_color, color: "#fff" }}>Pay with bKash</button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
