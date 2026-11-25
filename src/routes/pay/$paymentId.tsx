import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Clock, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BrandShell } from "@/components/app/brand-shell";
import { bdt, CopyButton, PROVIDER_META } from "@/components/app/shared";
import { chooseProvider, getCheckout, getPaymentStatus, submitTrx } from "@/lib/checkout.functions";
import { cn } from "@/lib/utils";

const checkoutQuery = (id: string) => ({ queryKey: ["checkout", id], queryFn: () => getCheckout({ data: { id } }) });

export const Route = createFileRoute("/pay/$paymentId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(checkoutQuery(params.paymentId)),
  head: ({ loaderData }) => {
    const name = loaderData?.merchant?.business_name ?? "Checkout";
    return { meta: [{ title: `Pay ${name}` }, { name: "description", content: `Secure mobile payment to ${name}` }, { property: "og:title", content: `Pay ${name}` }, { property: "og:description", content: `Secure mobile payment to ${name}` }, { name: "robots", content: "noindex" }] };
  },
  errorComponent: () => <div className="grid min-h-screen place-items-center text-muted-foreground">This payment link is invalid.</div>,
  component: Checkout,
});

const STEPS: Record<string, (n: string, amt: string, type: string) => string[]> = {
  bkash: (n, a, t) => ["Open the bKash app or dial *247#", `Choose “${t}”`, `Enter number ${n}`, `Enter amount ${a}`, "Confirm with your PIN", "Copy the TrxID from the confirmation"],
  nagad: (n, a, t) => ["Open the Nagad app or dial *167#", `Choose “${t}”`, `Enter number ${n}`, `Enter amount ${a}`, "Confirm with your PIN", "Copy the TxnID from the confirmation"],
  rocket: (n, a, t) => ["Open the Rocket app or dial *322#", `Choose “${t}”`, `Enter number ${n}`, `Enter amount ${a}`, "Confirm with your PIN", "Copy the TxnId from the confirmation"],
  upay: (n, a, t) => ["Open the Upay app", `Choose “${t}”`, `Enter number ${n}`, `Enter amount ${a}`, "Confirm with your PIN", "Copy the TrxID"],
};
const TYPE: Record<string, string> = { send_money: "Send Money", cash_out: "Cash Out", payment: "Payment" };

function Checkout() {
  const { paymentId } = Route.useParams();
  const qc = useQueryClient();
  const initial = Route.useLoaderData();
  const { data } = useQuery({ ...checkoutQuery(paymentId), initialData: initial });
  const choose = useServerFn(chooseProvider);
  const submit = useServerFn(submitTrx);
  const poll = useServerFn(getPaymentStatus);
  const [trx, setTrx] = useState("");
  const [busy, setBusy] = useState(false);
  const [left, setLeft] = useState(0);
  const [redirectIn, setRedirectIn] = useState(4);

  const p = data?.payment;
  const status = useQuery({
    queryKey: ["checkout-status", paymentId],
    queryFn: () => poll({ data: { id: paymentId } }),
    enabled: p?.status === "verifying",
    refetchInterval: 2500,
  });
  useEffect(() => { if (status.data?.status && status.data.status !== "verifying") void qc.invalidateQueries({ queryKey: ["checkout", paymentId] }); }, [status.data?.status, qc, paymentId]);
  useEffect(() => {
    if (!p) return;
    const t = setInterval(() => setLeft(Math.max(0, Math.floor((new Date(p.expires_at).getTime() - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [p]);
  useEffect(() => {
    if (p?.status !== "paid" || !p.success_url) return;
    if (redirectIn <= 0) {
      const u = new URL(p.success_url);
      u.searchParams.set("payment_id", p.id);
      u.searchParams.set("status", "COMPLETED");
      window.location.href = u.toString();
      return;
    }
    const t = setTimeout(() => setRedirectIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [p, redirectIn]);

  if (!data || !p) return null;
  const refresh = () => qc.invalidateQueries({ queryKey: ["checkout", paymentId] });

  async function pick(provider: "bkash" | "nagad" | "rocket" | "upay") {
    setBusy(true);
    try { await choose({ data: { id: paymentId, provider } }); await refresh(); } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); } finally { setBusy(false); }
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try { await submit({ data: { id: paymentId, trx_id: trx } }); await refresh(); } catch (err) { toast.error(err instanceof Error ? err.message.replace(/^\[.*?\]\s*/, "") : "Failed"); } finally { setBusy(false); }
  }

  const amount = bdt(p.amount);
  return (
    <BrandShell brand={data.merchant} testMode={p.mode === "test"}>
      <div className="flex items-start justify-between">
        <div><p className="text-sm text-muted-foreground">{p.description ?? "Amount to pay"}</p><p className="text-3xl font-bold">{amount}</p>{p.invoice_id && <p className="mt-0.5 font-mono text-xs text-muted-foreground">{p.invoice_id}</p>}</div>
        {(p.status === "pending") && <span className="flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 font-mono text-xs"><Clock className="size-3" />{Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}</span>}
      </div>

      {p.status === "paid" && (
        <div className="py-8 text-center">
          <CheckCircle2 className="mx-auto size-16 text-success" />
          <h2 className="mt-3 text-xl font-bold">Payment successful</h2>
          <p className="mt-1 font-mono text-sm text-muted-foreground">TrxID {p.trx_id}</p>
          {p.success_url && <p className="mt-4 text-sm text-muted-foreground">Returning to {data.merchant?.business_name} in {redirectIn}s…</p>}
        </div>
      )}
      {p.status === "expired" && (
        <div className="py-8 text-center"><XCircle className="mx-auto size-14 text-destructive" /><h2 className="mt-3 text-lg font-semibold">This payment has expired</h2>
          {p.cancel_url && <Button asChild variant="outline" className="mt-4"><a href={p.cancel_url}>Back to shop</a></Button>}</div>
      )}
      {p.status === "verifying" && (
        <div className="py-8 text-center">
          <Loader2 className="mx-auto size-12 animate-spin text-[var(--brand)]" />
          <h2 className="mt-3 text-lg font-semibold">Verifying your payment…</h2>
          <p className="mt-1 text-sm text-muted-foreground">TrxID <span className="font-mono">{p.trx_id}</span>. This usually takes a few seconds — keep this page open.</p>
        </div>
      )}
      {p.status === "pending" && !p.provider && (
        <div className="mt-6">
          <p className="mb-3 text-sm font-medium">Choose payment method</p>
          <div className="grid grid-cols-2 gap-3">
            {data.providers.map((pr) => (
              <button key={pr} disabled={busy} onClick={() => pick(pr as "bkash")} className={cn("rounded-xl py-4 font-semibold transition-transform hover:scale-[1.02] disabled:opacity-50", PROVIDER_META[pr]?.cls)}>{PROVIDER_META[pr]?.label}</button>
            ))}
          </div>
          {!data.providers.length && <p className="rounded-lg bg-muted p-4 text-center text-sm text-muted-foreground">No payment method is available right now. Please try again later.</p>}
        </div>
      )}
      {p.status === "pending" && p.provider && p.payment_number && (
        <div className="mt-5 space-y-5">
          <div className="flex items-center justify-between">
            <span className={cn("rounded-md px-2 py-0.5 text-xs font-semibold", PROVIDER_META[p.provider]?.cls)}>{PROVIDER_META[p.provider]?.label} · {TYPE[data.numberType ?? "send_money"]}</span>
            <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground" onClick={async () => { setBusy(true); try { await pick(p.provider as "bkash"); } finally { setBusy(false); } }}><ArrowLeft className="size-3" />refresh number</button>
          </div>
          <div className="rounded-xl border-2 border-dashed border-[var(--brand)] p-4">
            <p className="text-xs text-muted-foreground">{TYPE[data.numberType ?? "send_money"]} to this number</p>
            <div className="mt-1 flex items-center justify-between"><p className="font-mono text-2xl font-bold tracking-wider">{p.payment_number}</p><CopyButton value={p.payment_number} /></div>
            <div className="mt-3 flex items-center justify-between border-t pt-3"><p className="text-sm">Exact amount <span className="font-mono font-bold">{amount}</span></p><CopyButton value={String(p.amount)} /></div>
          </div>
          <ol className="space-y-1.5 text-sm">
            {(STEPS[p.provider] ?? STEPS["bkash"]!)(p.payment_number, amount, TYPE[data.numberType ?? "send_money"] ?? "Send Money").map((s, i) => (
              <li key={i} className="flex gap-2.5"><span className="grid size-5 shrink-0 place-items-center rounded-full bg-[var(--brand)] text-[10px] font-bold text-primary-foreground">{i + 1}</span>{s}</li>
            ))}
          </ol>
          <form onSubmit={send} className="space-y-3">
            <Input required placeholder="Enter Transaction ID (TrxID)" className="h-12 font-mono uppercase" value={trx} onChange={(e) => setTrx(e.target.value.replace(/\s/g, ""))} maxLength={14} />
            <button disabled={busy || trx.length < 6} className="h-12 w-full rounded-lg bg-[var(--brand)] font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Submitting…" : "Verify payment"}</button>
          </form>
          {p.cancel_url && <a href={p.cancel_url} className="block text-center text-xs text-muted-foreground hover:underline">Cancel and return</a>}
        </div>
      )}
    </BrandShell>
  );
}
