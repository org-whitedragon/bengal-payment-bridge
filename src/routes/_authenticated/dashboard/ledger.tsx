import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { bdt, PageHeader, when } from "@/components/app/shared";

export const Route = createFileRoute("/_authenticated/dashboard/ledger")({ head: () => ({ meta: [{"title": "ব্যালেন্স লেজার — White Dragon Pay"}, {"name": "description", "content": "পেমেন্টের জমা ও ব্যালেন্সের হিসাব দেখুন।"}, {"property": "og:title", "content": "ব্যালেন্স লেজার — White Dragon Pay"}, {"property": "og:description", "content": "পেমেন্টের জমা ও ব্যালেন্সের হিসাব দেখুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: Ledger });

function Ledger() {
  const { data = [] } = useQuery({
    queryKey: ["ledger"],
    queryFn: async () => (await supabase.from("ledger_entries").select("*").order("created_at", { ascending: false }).limit(1000)).data ?? [],
  });
  const bal = (mode: string) => data.filter((e) => e.mode === mode).reduce((s, e) => s + (e.entry_type === "credit" ? 1 : -1) * Number(e.amount), 0);
  return (
    <>
      <PageHeader title="Balance ledger" desc="Every confirmed payment is credited here automatically" />
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="bg-sidebar text-sidebar-foreground"><CardContent className="p-6"><p className="text-sm text-sidebar-foreground/60">Live balance</p><p className="mt-1 text-3xl font-bold text-sidebar-primary">{bdt(bal("live"))}</p></CardContent></Card>
        <Card><CardContent className="p-6"><p className="text-sm text-muted-foreground">Sandbox balance</p><p className="mt-1 text-3xl font-bold">{bdt(bal("test"))}</p></CardContent></Card>
      </div>
      <div className="mt-6 rounded-xl border bg-card">
        <Table>
          <TableHeader><TableRow><TableHead>Date</TableHead><TableHead>Description</TableHead><TableHead>Mode</TableHead><TableHead className="text-right">Amount</TableHead></TableRow></TableHeader>
          <TableBody>
            {data.map((e) => (
              <TableRow key={e.id}>
                <TableCell className="text-xs">{when(e.created_at)}</TableCell>
                <TableCell className="text-sm">{e.description}</TableCell>
                <TableCell><Badge variant="outline">{e.mode}</Badge></TableCell>
                <TableCell className={`text-right font-mono ${e.entry_type === "credit" ? "text-success" : "text-destructive"}`}>{e.entry_type === "credit" ? "+" : "−"}{bdt(e.amount)}</TableCell>
              </TableRow>
            ))}
            {!data.length && <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">No entries yet</TableCell></TableRow>}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
