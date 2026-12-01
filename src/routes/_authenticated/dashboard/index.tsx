import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ClipboardCheck, Clock, Database, History, ReceiptText, Store, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { bdt, ProviderBadge, StatusBadge, when } from "@/components/app/shared";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { PaymentReview } from "@/components/app/payment-review";

export const Route = createFileRoute("/_authenticated/dashboard/")({ head: () => ({ meta: [{"title": "লেনদেনের সারাংশ — AUTO PAY"}, {"name": "description", "content": "ব্র্যান্ড, পেমেন্ট ও লেনদেনের সারাংশ দেখুন।"}, {"property": "og:title", "content": "লেনদেনের সারাংশ — AUTO PAY"}, {"property": "og:description", "content": "ব্র্যান্ড, পেমেন্ট ও লেনদেনের সারাংশ দেখুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: Overview });

const RANGES = { today: 1, "7d": 7, "30d": 30 } as const;
type Range = keyof typeof RANGES;

function Stat({ icon: Icon, tone, title, value, sub, today, todayTone, children }: {
  icon: typeof Wallet; tone: string; title: string; value: string; sub?: string; today?: string; todayTone?: string; children?: React.ReactNode;
}) {
  return (
    <Card className="flex items-center gap-4 border-border/60 p-5 shadow-sm">
      <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-muted"><span className={cn("grid size-10 place-items-center rounded-xl text-primary-foreground", tone)}><Icon className="size-5" /></span></div>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-medium">{title}</p>
        <p className="mt-1 text-2xl font-bold tracking-tight">{value}</p>
        {sub && <p className="mt-1 text-sm text-muted-foreground">{sub} {today && <span className={cn("rounded px-1.5 py-0.5 text-xs font-semibold", todayTone)}>Today {today}</span>}</p>}
        {children && <div className="mt-3">{children}</div>}
      </div>
    </Card>
  );
}

function Overview() {
  const [range, setRange] = useState<Range>("7d");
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
  const ledger = useQuery({
    queryKey: ["ledger-balance"],
    queryFn: async () => (await supabase.from("ledger_entries").select("amount, entry_type, mode").eq("mode", "live")).data ?? [],
  });
  const brands = useQuery({ queryKey: ["brands-count"], queryFn: async () => (await supabase.from("brands").select("id", { count: "exact", head: true })).count ?? 0 });
  const stored = useQuery({ queryKey: ["stored-count"], queryFn: async () => (await supabase.from("device_transactions").select("id", { count: "exact", head: true })).count ?? 0 });

  const today = new Date().toISOString().slice(0, 10);
  const live = data.filter((p) => p.mode === "live");
  const paid = live.filter((p) => p.status === "paid");
  const pending = live.filter((p) => p.status === "pending" || p.status === "verifying");
  const sum = (a: typeof data) => a.reduce((s, p) => s + Number(p.amount), 0);
  const balance = (ledger.data ?? []).reduce((s, e) => s + (e.entry_type === "credit" ? 1 : -1) * Number(e.amount), 0);
  const paidToday = paid.filter((p) => p.paid_at?.startsWith(today));
  const pendingToday = pending.filter((p) => p.created_at.startsWith(today));

  const days = RANGES[range];
  const series = Array.from({ length: Math.max(days, 2) }, (_, i) => {
    const d = new Date(Date.now() - (Math.max(days, 2) - 1 - i) * 864e5).toISOString().slice(0, 10);
    const dayPaid = paid.filter((p) => p.paid_at?.startsWith(d));
    const by = (pr: string) => sum(dayPaid.filter((p) => p.provider === pr));
    return { day: new Date(d).toLocaleDateString("en-GB", { month: "short", day: "2-digit" }), Bkash: by("bkash"), Nagad: by("nagad"), Rocket: by("rocket"), Other: sum(dayPaid.filter((p) => !["bkash", "nagad", "rocket"].includes(p.provider ?? ""))) };
  });

  return (
    <div className="space-y-6">
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <Stat icon={Wallet} tone="bg-wallet" title="Wallet Balance" value={bdt(balance)}>
          <Link to="/dashboard/ledger" className="inline-block rounded-full bg-wallet px-5 py-2 text-sm font-semibold text-primary-foreground">View Ledger</Link>
        </Stat>
        <Stat icon={ReceiptText} tone="bg-success" title="Completed Transactions Amount" value={bdt(sum(paid))} sub="Completed Amount" today={bdt(sum(paidToday))} todayTone="bg-success/15 text-success" />
        <Stat icon={Clock} tone="bg-destructive" title="Pending Transactions Amount" value={bdt(sum(pending))} sub="Pending Amount" today={bdt(sum(pendingToday))} todayTone="bg-destructive/15 text-destructive" />
        <Stat icon={Database} tone="bg-success" title="Stored Data" value={String(stored.data ?? 0)} sub="SMS records received" />
        <Stat icon={ClipboardCheck} tone="bg-success" title="Completed Transactions" value={String(paid.length)} sub="Processed Successfully" today={String(paidToday.length)} todayTone="bg-success/15 text-success" />
        <Stat icon={History} tone="bg-success" title="Awaiting Processing" value={String(pending.length)} sub="Awaiting Processing" today={String(pendingToday.length)} todayTone="bg-destructive/15 text-destructive" />
        <Stat icon={Store} tone="bg-success" title="Brands" value={String(brands.data ?? 0)} sub="Registered brands" />
      </div>

      {data.some(p => p.review_reason && ["pending", "verifying", "expired"].includes(p.status)) && <section className="border-y py-5"><div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-semibold text-warning">রিভিউ প্রয়োজন</h2><Button asChild variant="outline" size="sm"><Link to="/dashboard/transactions">সব দেখুন</Link></Button></div>{data.filter(p => p.review_reason && ["pending", "verifying", "expired"].includes(p.status)).slice(0, 5).map(p => <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 border-b py-3"><div><p className="text-sm">{p.invoice_id ?? p.id.slice(0, 8)} · {bdt(p.amount)}</p><p className="mt-1 text-xs text-muted-foreground">{p.trx_id ?? "TrxID নেই"} · {p.review_reason} · {p.submission_count} বার</p></div><PaymentReview id={p.id} amount={p.amount} /></div>)}</section>}

      <Card className="border-border/60 p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold">Transaction Report</h2>
          <Select value={range} onValueChange={(v) => setRange(v as Range)}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="today">Today</SelectItem><SelectItem value="7d">Last 7 days</SelectItem><SelectItem value="30d">Last 30 days</SelectItem></SelectContent>
          </Select>
        </div>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={series}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={12} stroke="var(--muted-foreground)" />
              <YAxis tickLine={false} axisLine={false} fontSize={12} width={60} stroke="var(--muted-foreground)" />
              <Tooltip contentStyle={{ background: "var(--popover)", border: "1px solid var(--border)", borderRadius: 8, color: "var(--popover-foreground)" }} formatter={(v) => bdt(Number(v))} />
              <Legend />
              <Line type="monotone" dataKey="Bkash" stroke="var(--chart-1)" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Nagad" stroke="var(--chart-2)" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Rocket" stroke="var(--chart-3)" strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="Other" stroke="var(--chart-4)" strokeWidth={2.5} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="border-border/60 p-5">
        <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-semibold">Recent payments</h2><Link to="/dashboard/transactions" className="text-sm text-primary hover:underline">View all</Link></div>
        <div className="divide-y divide-border">
          {data.slice(0, 8).map((p) => (
            <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3 sm:flex">
              <div className="min-w-0 sm:flex-1"><p className="truncate font-medium">{p.invoice_id ?? p.id.slice(0, 8)}</p><p className="text-xs text-muted-foreground">{when(p.created_at)}{p.mode === "test" && " · test"}</p></div>
              <div className="flex items-center gap-3"><ProviderBadge provider={p.provider} /><span className="font-mono text-sm">{bdt(p.amount)}</span><StatusBadge status={p.status} /></div>
            </div>
          ))}
          {!data.length && <p className="py-6 text-center text-sm text-muted-foreground">No payments yet.</p>}
        </div>
      </Card>
    </div>
  );
}
