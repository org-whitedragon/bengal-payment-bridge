import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { bdt, PageHeader, ProviderBadge, StatusBadge, when } from "@/components/app/shared";
import { PaymentReview } from "@/components/app/payment-review";

export const Route = createFileRoute("/_authenticated/dashboard/transactions")({ head: () => ({ meta: [{"title": "লেনদেন — AUTO PAY"}, {"name": "description", "content": "পেমেন্টের অবস্থা ও লেনদেনের ইতিহাস দেখুন।"}, {"property": "og:title", "content": "লেনদেন — AUTO PAY"}, {"property": "og:description", "content": "পেমেন্টের অবস্থা ও লেনদেনের ইতিহাস দেখুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: Tx });

function Tx() {
  const [status, setStatus] = useState("all");
  const [mode, setMode] = useState("all");
  const [q, setQ] = useState("");
  const payments = useQuery({
    queryKey: ["payments", status, mode],
    queryFn: async () => {
      let r = supabase.from("payments").select("*").order("created_at", { ascending: false }).limit(300);
      if (status === "review") r = r.not("review_reason", "is", null).in("status", ["pending", "verifying", "expired"]);
      else if (status !== "all") r = r.eq("status", status);
      if (mode !== "all") r = r.eq("mode", mode);
      const { data, error } = await r;
      if (error) throw error;
      return data;
    },
    refetchInterval: 5000,
  });
  const sms = useQuery({
    queryKey: ["device_trx"],
    queryFn: async () => (await supabase.from("device_transactions").select("*").order("created_at", { ascending: false }).limit(300)).data ?? [],
    refetchInterval: 5000,
  });
  const hooks = useQuery({
    queryKey: ["webhooks"],
    queryFn: async () => (await supabase.from("webhook_deliveries").select("*").order("created_at", { ascending: false }).limit(200)).data ?? [],
    refetchInterval: 5000,
  });
  const rows = (payments.data ?? []).filter((p) => !q || [p.trx_id, p.invoice_id, p.id, p.customer_phone].some((v) => v?.toLowerCase().includes(q.toLowerCase())));

  return (
    <>
      <PageHeader title="Transactions" desc="Payments, device notifications and webhook deliveries" />
      <Tabs defaultValue="payments">
        <TabsList><TabsTrigger value="payments">Payments</TabsTrigger><TabsTrigger value="sms">Device notifications</TabsTrigger><TabsTrigger value="hooks">Webhook log</TabsTrigger></TabsList>
        <TabsContent value="payments" className="mt-4 space-y-3">
          <div className="flex flex-wrap gap-2">
            <Input placeholder="Search TrxID, invoice, phone…" value={q} onChange={(e) => setQ(e.target.value)} className="max-w-xs" />
            <Select value={status} onValueChange={setStatus}><SelectTrigger className="w-40"><SelectValue /></SelectTrigger><SelectContent>{["all", "review", "pending", "verifying", "paid", "expired", "failed"].map((s) => <SelectItem key={s} value={s}>{s === "all" ? "All statuses" : s === "review" ? "রিভিউ প্রয়োজন" : s}</SelectItem>)}</SelectContent></Select>
            <Select value={mode} onValueChange={setMode}><SelectTrigger className="w-32"><SelectValue /></SelectTrigger><SelectContent>{["all", "live", "test"].map((s) => <SelectItem key={s} value={s}>{s === "all" ? "All modes" : s}</SelectItem>)}</SelectContent></Select>
          </div>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Created</TableHead><TableHead>Invoice</TableHead><TableHead>Method</TableHead><TableHead>Number</TableHead><TableHead>TrxID</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Status</TableHead><TableHead>রিভিউ</TableHead></TableRow></TableHeader>
              <TableBody>
                {rows.map((p) => (
                  <TableRow key={p.id}>
                    <TableCell className="whitespace-nowrap text-xs">{when(p.created_at)}</TableCell>
                    <TableCell className="text-xs">{p.invoice_id ?? p.id.slice(0, 8)} {p.mode === "test" && <Badge variant="outline" className="ml-1">TEST</Badge>}</TableCell>
                    <TableCell><ProviderBadge provider={p.provider} /></TableCell>
                    <TableCell className="font-mono text-xs">{p.payment_number ?? "—"}</TableCell>
                    <TableCell className="font-mono text-xs">{p.trx_id ?? "—"}</TableCell>
                    <TableCell className="text-right font-mono">{bdt(p.amount)}</TableCell>
                    <TableCell><StatusBadge status={p.status} /></TableCell>
                    <TableCell><p className="mb-2 text-xs text-warning">{p.review_reason}{p.submission_count > 0 && ` · ${p.submission_count} বার`}</p>{["pending", "verifying", "expired"].includes(p.status) && <PaymentReview id={p.id} amount={p.amount} />}</TableCell>
                  </TableRow>
                ))}
                {!rows.length && <TableRow><TableCell colSpan={8} className="py-8 text-center text-muted-foreground">No payments found</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        <TabsContent value="sms" className="mt-4">
          <p className="mb-3 text-sm text-muted-foreground">Only the extracted fields are stored. The original SMS text is discarded after parsing.</p>
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Received</TableHead><TableHead>Provider</TableHead><TableHead>TrxID</TableHead><TableHead>Sender</TableHead><TableHead className="text-right">Amount</TableHead><TableHead>Match</TableHead></TableRow></TableHeader>
              <TableBody>
                {(sms.data ?? []).map((d) => (
                  <TableRow key={d.id}>
                    <TableCell className="text-xs">{when(d.received_at)} {d.simulated && <Badge variant="outline" className="ml-1">SIM</Badge>}</TableCell>
                    <TableCell><ProviderBadge provider={d.provider} /></TableCell>
                    <TableCell className="font-mono text-xs">{d.trx_id}</TableCell>
                    <TableCell className="font-mono text-xs">{d.sender ?? "—"}</TableCell>
                    <TableCell className="text-right font-mono">{bdt(d.amount)}</TableCell>
                    <TableCell>{d.matched_payment_id ? <Badge className="bg-success text-success-foreground">Matched</Badge> : <Badge variant="secondary">Unmatched</Badge>}</TableCell>
                  </TableRow>
                ))}
                {!sms.data?.length && <TableRow><TableCell colSpan={6} className="py-8 text-center text-muted-foreground">No notifications yet</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        <TabsContent value="hooks" className="mt-4">
          <div className="rounded-xl border bg-card">
            <Table>
              <TableHeader><TableRow><TableHead>Sent</TableHead><TableHead>Event</TableHead><TableHead>URL</TableHead><TableHead>HTTP</TableHead><TableHead>Response</TableHead></TableRow></TableHeader>
              <TableBody>
                {(hooks.data ?? []).map((h) => (
                  <TableRow key={h.id}>
                    <TableCell className="text-xs">{when(h.created_at)}</TableCell>
                    <TableCell className="font-mono text-xs">{h.event}</TableCell>
                    <TableCell className="max-w-48 truncate text-xs">{h.url}</TableCell>
                    <TableCell><Badge className={h.success ? "bg-success text-success-foreground" : "bg-destructive text-destructive-foreground"}>{h.status_code ?? "ERR"}</Badge></TableCell>
                    <TableCell className="max-w-64 truncate font-mono text-xs">{h.response_body}</TableCell>
                  </TableRow>
                ))}
                {!hooks.data?.length && <TableRow><TableCell colSpan={5} className="py-8 text-center text-muted-foreground">No webhook deliveries yet</TableCell></TableRow>}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
      </Tabs>
    </>
  );
}
