import { Link, useNavigate } from "@tanstack/react-router";
import { queryOptions, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Check, Clock3, CreditCard, Layers, LockKeyhole, Plus, ShieldCheck, Smartphone, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { bdt, when, StatusBadge, PageHeader } from "./shared";
import { addFunds, buyPlan, getBilling } from "@/lib/billing.functions";
import { capacityAvailable, limitLabel, remainingSeconds } from "@/lib/billing-policy";

export const billingQuery = queryOptions({ queryKey: ["billing"], queryFn: () => getBilling(), staleTime: 10000, refetchInterval: 30000 });
export function BillingNotice() {
  const { data } = useQuery(billingQuery);
  if (!data || data.state.enabled) return null;
  return <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-l-2 border-warning bg-warning/10 px-4 py-3 text-sm"><span className="flex items-center gap-2"><LockKeyhole className="size-4 text-warning" />{data.state.subscription ? "প্ল্যানের মেয়াদ শেষ। গেটওয়ে বন্ধ আছে।" : "ব্র্যান্ড ও ডিভাইস যোগ করতে সক্রিয় প্ল্যান প্রয়োজন।"}</span><Button asChild variant="outline" size="sm"><Link to="/dashboard/plans">প্ল্যান দেখুন</Link></Button></div>;
}
export function useCapacity(kind: "brands" | "devices") {
  const { data } = useQuery(billingQuery);
  const state = data?.state;
  const limit = kind === "brands" ? state?.subscription?.brand_limit : state?.subscription?.device_limit;
  return Boolean(state?.enabled && (state.free_pass || (limit !== undefined && capacityAvailable(state[kind], limit))));
}
function Countdown({ expires }: { expires: string | null }) {
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(timer); }, []);
  const seconds = remainingSeconds(expires, now);
  const parts = [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60];
  return <div className="grid max-w-xl grid-cols-4 gap-3">{parts.map((value, index) => <div key={index} className="border-b-2 border-primary/40 py-5 text-center"><p className="font-mono text-3xl font-semibold">{String(value).padStart(2, "0")}</p><p className="mt-2 text-xs text-muted-foreground">{["দিন", "ঘণ্টা", "মিনিট", "সেকেন্ড"][index]}</p></div>)}</div>;
}
export function BillingView({ view }: { view: "plans" | "my-plan" | "add-funds" }) {
  const { data } = useSuspenseQuery(billingQuery);
  const purchase = useServerFn(buyPlan), deposit = useServerFn(addFunds);
  const navigate = useNavigate(), qc = useQueryClient();
  const [selected, setSelected] = useState<(typeof data.plans)[number] | null>(null);
  const [busy, setBusy] = useState(false), [amount, setAmount] = useState(""), [error, setError] = useState("");
  const state = data.state;
  const refresh = () => qc.invalidateQueries({ queryKey: ["billing"] });
  async function buy() {
    if (!selected) return;
    setBusy(true); setError("");
    try { await purchase({ data: { id: selected.id } }); await refresh(); setSelected(null); toast.success("প্ল্যান সক্রিয় হয়েছে"); await navigate({ to: "/dashboard/my-plan" }); } catch (e) { setError(e instanceof Error ? e.message : "প্ল্যান কেনা যায়নি"); } finally { setBusy(false); }
  }
  return <div className="font-bangla">
    <PageHeader title={view === "plans" ? "আপনার জন্য সঠিক প্ল্যান" : view === "my-plan" ? "আমার প্ল্যান" : "ব্যালেন্স ডিপোজিট"}><Button asChild variant="outline"><Link to="/dashboard/add-funds"><Wallet className="size-4" />{bdt(state.balance)}</Link></Button></PageHeader>
    {view === "plans" && <>
      <div className="mb-7 flex flex-wrap items-center gap-3 border-b pb-5 text-sm text-muted-foreground"><ShieldCheck className="size-5 text-primary" /><span>বিকাশ · নগদ · রকেট</span><span className="ml-auto">{state.free_pass ? "আপনার ফ্রি পাস সক্রিয়" : state.enabled ? `${state.subscription?.plan_name} সক্রিয়` : "কোনো সক্রিয় প্ল্যান নেই"}</span></div>
      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">{data.plans.map((plan, index) => {
        const current = state.subscription?.plan_id === plan.id;
        return <article key={plan.id} className={`flex min-h-80 flex-col rounded-lg border bg-card p-6 ${current ? "border-primary" : "border-border"}`}>
          <div className="flex items-start justify-between gap-3"><span className={`grid size-11 place-items-center rounded-md ${index % 2 ? "bg-chart-1/15 text-chart-1" : "bg-primary/15 text-primary"}`}><Layers className="size-6" /></span>{current && <span className="text-xs font-semibold text-primary">{state.enabled ? "বর্তমান প্ল্যান" : "মেয়াদ শেষ"}</span>}</div>
          <h2 className="mt-5 text-lg font-semibold">{plan.name}</h2><p className="mt-1 text-sm text-muted-foreground">{plan.duration_days} দিন</p>
          <p className="my-6 font-sans text-3xl font-bold">{bdt(plan.price)}<span className="ml-2 text-xs font-normal text-muted-foreground">/ সম্পূর্ণ মেয়াদ</span></p>
          <ul className="mb-6 space-y-3 text-sm"><li className="flex items-center gap-2"><Check className="size-4 text-primary" />{limitLabel(plan.brand_limit)} ব্র্যান্ড</li><li className="flex items-center gap-2"><Check className="size-4 text-primary" />{limitLabel(plan.device_limit)} ডিভাইস</li><li className="flex items-center gap-2"><Check className="size-4 text-primary" />অটোমেটেড পেমেন্ট ও ম্যানুয়াল রিভিউ</li></ul>
          <Button className="mt-auto w-full" variant={current ? "default" : "outline"} onClick={() => { setError(""); setSelected(plan); }}><CreditCard className="size-4" />{current ? "রিনিউ করুন" : "প্ল্যান কিনুন"}</Button>
        </article>;
      })}</div>
    </>}
    {view === "my-plan" && <section className="border-t py-8">
      <div className="flex items-center gap-3 text-primary"><ShieldCheck className="size-7" /><span>{state.free_pass ? "ফ্রি পাস" : state.enabled ? "গেটওয়ে সক্রিয়" : "গেটওয়ে বন্ধ"}</span></div>
      <h2 className="mt-5 text-3xl font-semibold">{state.free_pass ? "বিশেষ অ্যাক্সেস" : state.subscription?.plan_name ?? "এখনো প্ল্যান কেনা হয়নি"}</h2>
      {!state.free_pass && <div className="mt-6"><Countdown expires={state.subscription?.expires_at ?? null} /><p className="mt-4 text-sm text-muted-foreground">মেয়াদ শেষ: {when(state.subscription?.expires_at ?? null)}</p></div>}
      <div className="my-8 grid max-w-xl grid-cols-2 gap-6 border-y py-6"><div><Layers className="mb-2 size-5 text-chart-1" /><p className="font-semibold">ব্র্যান্ড {state.brands} / {state.free_pass ? "আনলিমিটেড" : limitLabel(state.subscription?.brand_limit ?? 0)}</p></div><div><Smartphone className="mb-2 size-5 text-primary" /><p className="font-semibold">ডিভাইস {state.devices} / {state.free_pass ? "আনলিমিটেড" : limitLabel(state.subscription?.device_limit ?? 0)}</p></div></div>
      <Button asChild><Link to="/dashboard/plans"><Clock3 className="size-4" />{state.subscription ? "রিনিউ / প্ল্যান পরিবর্তন" : "প্ল্যান বেছে নিন"}</Link></Button>
    </section>}
    {view === "add-funds" && <>
      <section className="grid gap-8 border-y py-7 md:grid-cols-2"><div><Wallet className="size-7 text-primary" /><p className="mt-4 text-sm text-muted-foreground">প্ল্যান কেনার ব্যালেন্স</p><p className="mt-2 font-sans text-4xl font-semibold">{bdt(state.balance)}</p><p className="mt-3 text-xs text-muted-foreground">মার্চেন্টের পেমেন্ট ব্যালেন্স থেকে আলাদা</p></div><form className="space-y-4" onSubmit={async e => { e.preventDefault(); setBusy(true); setError(""); try { const result = await deposit({ data: { amount: Number(amount) } }); await refresh(); await navigate({ to: "/pay/$paymentId", params: { paymentId: result.id } }); } catch(e) { setError(e instanceof Error ? e.message : "ডিপোজিট করা যায়নি"); } finally { setBusy(false); } }}><label htmlFor="deposit-amount" className="block text-sm font-medium">ডিপোজিটের পরিমাণ (BDT)</label><Input id="deposit-amount" type="number" min="1" max="1000000" step="0.01" required value={amount} onChange={e => setAmount(e.target.value)} className="h-12" placeholder="500" /><Button className="w-full" disabled={busy}><Plus className="size-4" />{busy ? "পেমেন্ট খুলছে…" : "AUTO PAY দিয়ে ডিপোজিট"}</Button>{error && <p role="alert" className="text-sm text-destructive">{error}</p>}</form></section>
      <h2 className="mb-3 mt-8 text-lg font-semibold">ডিপোজিটের ইতিহাস</h2><div className="overflow-auto"><table className="w-full text-left text-sm"><thead className="border-b text-muted-foreground"><tr><th className="py-3">সময়</th><th>পরিমাণ</th><th>TrxID</th><th>অবস্থা</th><th /></tr></thead><tbody>{data.deposits.map(d => <tr key={d.id} className="border-b"><td className="whitespace-nowrap py-4 pr-4 text-xs">{when(d.created_at)}</td><td className="pr-4 font-sans">{bdt(d.amount)}</td><td className="pr-4 font-mono text-xs">{d.trx_id ?? "—"}</td><td className="pr-4"><StatusBadge status={d.status} /></td><td>{["pending", "verifying"].includes(d.status) && <Button asChild size="sm" variant="outline"><Link to="/pay/$paymentId" params={{ paymentId: d.payment_id }}>পেমেন্ট খুলুন</Link></Button>}</td></tr>)}</tbody></table>{!data.deposits.length && <p className="py-8 text-center text-muted-foreground">এখনো কোনো ডিপোজিট নেই</p>}</div>
      <h2 className="mb-3 mt-8 text-lg font-semibold">ব্যালেন্সের হিসাব</h2>{data.ledger.map(entry => <div key={entry.id} className="flex justify-between gap-3 border-b py-3 text-sm"><div><p>{entry.description}</p><p className="mt-1 text-xs text-muted-foreground">{when(entry.created_at)}</p></div><span className={entry.amount > 0 ? "font-sans text-primary" : "font-sans text-muted-foreground"}>{entry.amount > 0 ? "+" : ""}{bdt(entry.amount)}</span></div>)}
    </>}
    <Dialog open={Boolean(selected)} onOpenChange={o => { if (!o && !busy) setSelected(null); }}><DialogContent><DialogHeader><DialogTitle>{selected?.name} — ক্রয় নিশ্চিত করুন</DialogTitle></DialogHeader><p className="text-sm">মূল্য {bdt(selected?.price ?? 0)} · মেয়াদ {selected?.duration_days} দিন</p><p className="text-sm text-muted-foreground">বর্তমান ব্যালেন্স {bdt(state.balance)}</p>{state.subscription && state.subscription.plan_id !== selected?.id && state.enabled && <p className="text-sm text-warning">নতুন প্ল্যান এখন থেকে শুরু হবে; আগের প্ল্যানের অবশিষ্ট সময় যোগ হবে না।</p>}{error && <p role="alert" className="text-sm text-destructive">{error}</p>}{state.balance < (selected?.price ?? 0) ? <Button asChild><Link to="/dashboard/add-funds" onClick={() => setSelected(null)}>আগে ডিপোজিট করুন</Link></Button> : <Button disabled={busy} onClick={() => void buy()}>{busy ? "অপেক্ষা করুন…" : "ব্যালেন্স দিয়ে কিনুন"}</Button>}</DialogContent></Dialog>
  </div>;
}