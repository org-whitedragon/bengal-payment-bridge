import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { bdt, PageHeader, ProviderBadge, StatusBadge, when } from "@/components/app/shared";

export const Route = createFileRoute("/_authenticated/dashboard/")({ component: Overview });

function Overview() {
  const { data = [] } = useQuery({
    queryKey: ["payments", "30d"],
    queryFn: async () => {
      const since = new Date(Date.now() - 30 * 864e5).toISOString();
      const { data, error } = await supabase.from("payments").select("*").gte("created_at", since).order("created_at", { ascending: false }).limit(1000);
      if (error) throw error;
      return data;
    },
    refetchInterval: 10000,
  });
  const live = data.filter((p) => p.mode === "live");
  const paid = live.filter((p) => p.status === "paid");
  const volume = paid.reduce((s, p) => s + Number(p.amount), 0);
  const today = new Date().toISOString().slice(0, 10);
  const todayVol = paid.filter((p) => p.paid_at?.startsWith(today)).reduce((s, p) => s + Number(p.amount), 0);
  const rate = live.length ? Math.round((paid.length / live.length) * 100) : 0;
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10);
    return { day: d.slice(5), amount: paid.filter((p) => p.paid_at?.startsWith(d)).reduce((s, p) => s + Number(p.amount), 0) };
  });
  const byProvider = ["bkash", "nagad", "rocket", "upay"].map((pr) => ({ pr, v: paid.filter((p) => p.provider === pr).reduce((s, p) => s + Number(p.amount), 0) }));

  return (
    <>
      <PageHeader title="Overview" desc="Live mode · last 30 days">
        <Button asChild variant="outline"><Link to="/dashboard/simulator">Open sandbox</Link></Button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-4">
        {[
          ["Collected (30d)", bdt(volume)],
          ["Collected today", bdt(todayVol)],
          ["Completed payments", String(paid.length)],
          ["Success rate", `${rate}%`],
        ].map(([k, v]) => (
          <Card key={k}><CardContent className="p-5"><p className="text-sm text-muted-foreground">{k}</p><p className="mt-1 text-2xl font-bold">{v}</p></CardContent></Card>
        ))}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">Daily volume</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={days}>
                <CartesianGrid vertical={false} stroke="var(--border)" />
                <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
                <YAxis tickLine={false} axisLine={false} fontSize={11} width={50} />
                <Tooltip formatter={(v) => bdt(Number(v))} />
                <Bar dataKey="amount" fill="var(--chart-1)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">By provider</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            {byProvider.map(({ pr, v }) => (
              <div key={pr} className="flex items-center justify-between"><ProviderBadge provider={pr} /><span className="font-mono text-sm">{bdt(v)}</span></div>
            ))}
          </CardContent>
        </Card>
      </div>
      <Card className="mt-4">
        <CardHeader><CardTitle className="text-base">Recent payments</CardTitle></CardHeader>
        <CardContent className="divide-y">
          {data.slice(0, 8).map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 py-3 text-sm">
              <div className="min-w-0"><p className="truncate font-medium">{p.invoice_id ?? p.id.slice(0, 8)}</p><p className="text-xs text-muted-foreground">{when(p.created_at)} {p.mode === "test" && "· TEST"}</p></div>
              <ProviderBadge provider={p.provider} />
              <span className="font-mono">{bdt(p.amount)}</span>
              <StatusBadge status={p.status} />
            </div>
          ))}
          {!data.length && <p className="py-6 text-center text-sm text-muted-foreground">No payments yet. Create a payment link or run the sandbox to see one here.</p>}
        </CardContent>
      </Card>
    </>
  );
}
