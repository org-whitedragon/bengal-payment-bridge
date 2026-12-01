import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { Check, CheckCircle2, Copy, Loader2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { chooseProvider, getCheckout, getPaymentStatus, submitTrx } from "@/lib/checkout.functions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { verificationWaitRemaining } from "@/lib/checkout-policy";

export const checkoutQuery = (id: string) => ({ queryKey: ["checkout", id], queryFn: () => getCheckout({ data: { id } }) });
type Data = Awaited<ReturnType<typeof getCheckout>>;
type Lang = "bn" | "en";
type Prov = "bkash" | "nagad" | "rocket" | "upay";

const NAME: Record<Lang, Record<string, string>> = {
  bn: { bkash: "বিকাশ", nagad: "নগদ", rocket: "রকেট", upay: "উপায়" },
  en: { bkash: "Bkash", nagad: "Nagad", rocket: "Rocket", upay: "Upay" },
};
const LOGO: Record<string, string> = { bkash: "bg-bkash", nagad: "bg-nagad", rocket: "bg-rocket", upay: "bg-upay" };
const BTN: Record<string, string> = { bkash: "bg-bkash", nagad: "bg-nagad-btn", rocket: "bg-rocket", upay: "bg-upay" };

const T = {
  bn: {
    exact: "কম বা বেশি টাকা পাঠাবেন না",
    warn: (a: string) => `আপনি যদি টাকার পরিমাণ পরিবর্তন করেন (${a}), আপনি ক্রেডিট পেতে সক্ষম হবেন না।`,
    choose: "পেমেন্ট মেথড নির্বাচন করুন",
    none: "এই মুহূর্তে কোনো পেমেন্ট মেথড পাওয়া যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।",
    deposit: "Deposit",
    intro: (p: string) => `নিচে দেওয়া ${p} নাম্বারে নির্দিষ্ট টাকা জমা করুন। অনুগ্রহ করে সঠিক type নির্বাচন করে নির্দেশনা অনুসরণ করুন।`,
    walletNote: (t: string) => `এই নাম্বারে শুধুমাত্র ${t} গ্রহণ করা হয়`,
    typeNote: (p: string, t: string, how: string) => `এই ${p} ${t} নাম্বারে শুধুমাত্র ${how} গ্রহণ করা হয়।`,
    how: { send_money: "সেন্ড মানি", cash_out: "ক্যাশ আউট", payment: "পেমেন্ট" } as Record<string, string>,
    copy: "কপি", copied: "কপি হয়েছে",
    trxLabel: "ক্যাশআউট / সেন্ড মানি TrxID নম্বরটি লিখুন",
    trxPh: "TrxID লিখুন",
    caution: "সতর্কতা:", cautionBody: "লেনদেন আইডি সঠিকভাবে পূরণ করতে হবে, অন্যথায় ক্রেডিট ব্যর্থ হবে!!",
    submit: "জমা দিন", submitting: "জমা হচ্ছে…", change: "অন্য মেথড বেছে নিন",
    verifying: "পেমেন্ট যাচাই করা হচ্ছে…", verifyingBody: "কয়েক সেকেন্ড লাগতে পারে, পেজটি খোলা রাখুন।",
    success: "পেমেন্ট সফল হয়েছে", returning: (s: number) => `${s} সেকেন্ডে ফিরে যাচ্ছে…`,
    expired: "এই পেমেন্টের সময় শেষ হয়ে গেছে", back: "ফিরে যান", test: "টেস্ট মোড — আসল টাকা নয়",
  },
  en: {
    exact: "Do not send more or less",
    warn: (a: string) => `If you change the amount (${a}), you will not receive credit.`,
    choose: "Choose a payment method",
    none: "No payment method is available right now. Please try again later.",
    deposit: "Deposit",
    intro: (p: string) => `Send the exact amount to the ${p} number below. Please choose the correct type and follow the instructions.`,
    walletNote: (t: string) => `This number only accepts ${t}`,
    typeNote: (p: string, t: string, how: string) => `This ${p} ${t} number only accepts ${how}.`,
    how: { send_money: "Send Money", cash_out: "Cash Out", payment: "Payment" } as Record<string, string>,
    copy: "Copy", copied: "Copied",
    trxLabel: "Enter the Cash Out / Send Money TrxID",
    trxPh: "Enter TrxID",
    caution: "Caution:", cautionBody: "Enter the transaction ID correctly, otherwise the credit will fail!!",
    submit: "Submit", submitting: "Submitting…", change: "Choose another method",
    verifying: "Verifying your payment…", verifyingBody: "This can take a few seconds — keep this page open.",
    success: "Payment successful", returning: (s: number) => `Returning in ${s}s…`,
    expired: "This payment has expired", back: "Go back", test: "Test mode — no real money",
  },
};
const TYPE_WORD: Record<string, string> = { send_money: "Personal", cash_out: "Agent", payment: "Merchant" };

function CopyNum({ value, lang }: { value: string; lang: Lang }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={() => { void navigator.clipboard.writeText(value); setDone(true); setTimeout(() => setDone(false), 1500); }}
      className="flex shrink-0 items-center gap-1.5 rounded-lg bg-checkout-copy-bg px-4 py-2.5 text-sm font-semibold text-checkout-copy-fg">
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}{done ? T[lang].copied : T[lang].copy}
    </button>
  );
}

export function CheckoutView({ paymentId, initial }: { paymentId: string; initial: Data }) {
  const qc = useQueryClient();
  const { data } = useQuery({ ...checkoutQuery(paymentId), initialData: initial });
  const choose = useServerFn(chooseProvider);
  const submit = useServerFn(submitTrx);
  const poll = useServerFn(getPaymentStatus);
  const [lang, setLang] = useState<Lang>(data?.brand?.page_language === "en" ? "en" : "bn");
  const [trx, setTrx] = useState("");
  const [busy, setBusy] = useState(false);
  const [redirectIn, setRedirectIn] = useState(4);
  const [waitingExpired, setWaitingExpired] = useState(false);
  const [showRetry, setShowRetry] = useState(false);
  const p = data?.payment;

  const status = useQuery({ queryKey: ["checkout-status", paymentId], queryFn: () => poll({ data: { id: paymentId } }), enabled: p?.status === "verifying" || p?.status === "pending" || p?.status === "expired", refetchInterval: 1000 });
  useEffect(() => {
    setWaitingExpired(false);
    setShowRetry(false);
    if (p?.status !== "verifying") return;
    const timer = setTimeout(() => { setWaitingExpired(true); setShowRetry(true); }, verificationWaitRemaining(p.verification_started_at));
    return () => clearTimeout(timer);
  }, [p?.status, p?.verification_started_at, p?.trx_id]);
  useEffect(() => { if (status.data?.status && status.data.status !== p?.status) void qc.invalidateQueries({ queryKey: ["checkout", paymentId] }); }, [status.data?.status, p?.status, qc, paymentId]);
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
  const t = T[lang];
  const refresh = () => qc.invalidateQueries({ queryKey: ["checkout", paymentId] });
  const amount = `${p.currency} ${p.amount.toFixed(2)}`;
  const shopName = data.brand?.name ?? data.merchant?.business_name ?? "PAY SERVICE";
  const css = (data.brand?.custom_css ?? "").replace(/</g, "");

  async function pick(provider: Prov) {
    setBusy(true);
    try { await choose({ data: { id: paymentId, provider } }); await refresh(); } catch (e) { toast.error(e instanceof Error ? e.message : "Failed"); } finally { setBusy(false); }
  }
  async function send(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try { await submit({ data: { id: paymentId, trx_id: trx } }); await refresh(); } catch (err) { toast.error(err instanceof Error ? err.message.replace(/^\[.*?\]\s*/, "") : "Failed"); } finally { setBusy(false); }
  }

  const pr = p.provider ?? "bkash";
  const nType = data.numberType ?? "send_money";
  const pName = NAME[lang][pr] ?? pr;
  const retryTitle = lang === "bn" ? "TrxID পাওয়া যাচ্ছে না" : "TrxID not found yet";
  const retryBody = lang === "bn" ? "এই TrxID-এর সঙ্গে পরিমাণ মিলে এমন পেমেন্ট নোটিফিকেশন এখনও পাওয়া যায়নি। একটু পরে আবার চেষ্টা করুন অথবা সঠিক TrxID দিন। টাকা আবার পাঠাবেন না।" : "No matching payment notification for this TrxID and amount has arrived yet. Try again shortly or enter the correct TrxID. Do not send money again.";

  return (
    <div className="min-h-screen bg-checkout-page font-bangla text-foreground">
      <Dialog open={showRetry && p.status === "verifying"} onOpenChange={setShowRetry}>
        <DialogContent><DialogHeader><DialogTitle>{retryTitle}</DialogTitle><DialogDescription>{retryBody}</DialogDescription></DialogHeader><Button onClick={() => setShowRetry(false)}>{lang === "bn" ? "TrxID যাচাই করে আবার দিন" : "Check and retry TrxID"}</Button></DialogContent>
      </Dialog>
      {css && <style>{css}</style>}
      <div className="mx-auto min-h-screen max-w-md bg-card shadow-sm">
        <header className="flex items-start justify-between gap-3 bg-checkout-head px-5 py-5 text-primary-foreground">
          <div className="min-w-0"><p className="text-2xl font-bold">{amount}</p><p className="mt-1 text-sm font-medium">{t.exact}</p></div>
          <div className="flex shrink-0 flex-col items-end gap-2">
            <span className="max-w-40 truncate rounded-md bg-foreground/20 px-3 py-1.5 text-xs font-bold uppercase">{shopName}</span>
            <div className="flex gap-1.5">
              {(["en", "bn"] as const).map((l) => (
                <button key={l} onClick={() => setLang(l)} className={cn("rounded-md px-2.5 py-1 text-xs font-semibold", lang === l ? "bg-card text-checkout-head" : "bg-card/80 text-checkout-head")}>{l === "en" ? "EN" : "বাংলা"}</button>
              ))}
            </div>
          </div>
        </header>
        {p.mode === "test" && <p className="bg-warning px-4 py-1.5 text-center text-xs font-semibold text-warning-foreground">{t.test}</p>}

        {p.status === "paid" && (
          <div className="px-6 py-14 text-center">
            <CheckCircle2 className="mx-auto size-20 text-success" />
            <h2 className="mt-4 text-2xl font-bold">{t.success}</h2>
            <p className="mt-2 font-mono text-sm text-muted-foreground">TrxID {p.trx_id}</p>
            {p.success_url && <p className="mt-4 text-sm text-muted-foreground">{t.returning(redirectIn)}</p>}
          </div>
        )}
        {(p.status === "expired" || p.status === "failed") && (
          <div className="px-6 py-14 text-center"><XCircle className="mx-auto size-16 text-destructive" /><h2 className="mt-4 text-xl font-semibold">{p.status === "failed" ? (lang === "bn" ? "পেমেন্ট প্রত্যাখ্যান করা হয়েছে" : "Payment rejected") : t.expired}</h2>
            {p.cancel_url && <a href={p.cancel_url} className="mt-5 inline-block rounded-full border px-6 py-2 font-semibold">{t.back}</a>}</div>
        )}
        {p.status === "verifying" && (
          <div className="px-6 py-14 text-center">
            {waitingExpired ? <XCircle className="mx-auto size-14 text-warning" /> : <Loader2 className="mx-auto size-14 animate-spin text-checkout-head" />}
            <h2 className="mt-4 text-xl font-semibold">{waitingExpired ? retryTitle : t.verifying}</h2>
            <p className="mt-2 text-sm text-muted-foreground">TrxID <span className="font-mono">{p.trx_id}</span> · {waitingExpired ? retryBody : t.verifyingBody}</p>
            {p.payment_number && <form onSubmit={send} className="mt-6 space-y-3"><input aria-label="সঠিক TrxID" placeholder={t.trxPh} value={trx} maxLength={14} onChange={e => setTrx(e.target.value.toUpperCase())} className="h-12 w-full rounded-md border bg-card px-3 font-mono" /><Button disabled={busy || trx.length < 6} className="h-12 w-full bg-checkout-head text-primary-foreground">{busy ? t.submitting : lang === "bn" ? "আবার যাচাই করুন / সঠিক TrxID দিন" : "Retry / correct TrxID"}</Button></form>}
          </div>
        )}

        {p.status === "pending" && (
          <>
            <div className="mx-5 mt-5 rounded-lg border border-checkout-warn-fg/20 bg-checkout-warn-bg p-4 text-center text-sm font-medium text-checkout-warn-fg">{t.warn(amount)}</div>
            {!p.provider && (
              <div className="p-5">
                <p className="mb-3 font-semibold">{t.choose}</p>
                <div className="grid grid-cols-2 gap-3">
                  {data.providers.map((x) => (
                    <button key={x} disabled={busy} onClick={() => void pick(x as Prov)} className="flex items-center gap-3 rounded-xl border bg-card p-3 text-left font-semibold shadow-xs transition-transform hover:scale-[1.02] disabled:opacity-50">
                      <span className={cn("grid size-10 place-items-center rounded-lg text-sm font-bold text-primary-foreground", LOGO[x])}>{NAME.en[x]?.slice(0, 1)}</span>{NAME[lang][x]}
                    </button>
                  ))}
                </div>
                {!data.providers.length && <p className="rounded-lg bg-muted p-4 text-center text-sm text-muted-foreground">{t.none}</p>}
              </div>
            )}
            {p.provider && p.payment_number && (
              <>
                <div className="mt-5 flex items-center gap-4 bg-checkout-banner px-5 py-4 text-primary-foreground">
                  <span className="grid size-14 shrink-0 place-items-center rounded-xl bg-card"><span className={cn("grid size-10 place-items-center rounded-lg text-lg font-bold text-primary-foreground", LOGO[pr])}>{NAME.en[pr]?.slice(0, 1)}</span></span>
                  <p className="text-lg font-semibold">{NAME.en[pr]} {t.deposit}</p>
                </div>
                <form onSubmit={send} className="space-y-4 p-5">
                  <p className="text-[15px] leading-relaxed">{t.intro(lang === "bn" ? (NAME.en[pr] ?? pName) : pName)}</p>
                  <div>
                    <p className="text-[15px] font-semibold">Wallet No <span className="text-xs font-normal text-muted-foreground">{t.walletNote(TYPE_WORD[nType] ?? "")}</span> <span className="text-destructive">*</span></p>
                    <p className="mt-2 rounded-md border-l-4 border-bkash bg-checkout-warn-bg px-4 py-3 text-sm text-checkout-warn-fg">{t.typeNote(pName, TYPE_WORD[nType] ?? "", t.how[nType] ?? "")}</p>
                  </div>
                  <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/50 p-4">
                    <span className="font-mono text-xl font-bold tracking-wide">{p.payment_number}</span>
                    <CopyNum value={p.payment_number} lang={lang} />
                  </div>
                  <div>
                    <label htmlFor="trx" className="text-[15px] font-semibold">{t.trxLabel} <span className="text-destructive">*</span></label>
                    <input id="trx" required placeholder={t.trxPh} value={trx} maxLength={14} onChange={(e) => setTrx(e.target.value.replace(/\s/g, "").toUpperCase())}
                      className="mt-2 h-14 w-full rounded-xl border-2 border-checkout-warn-fg/60 bg-card px-4 font-mono text-lg outline-hidden focus:border-checkout-warn-fg" />
                  </div>
                  <div className="rounded-lg border border-checkout-warn-fg/20 bg-checkout-warn-bg p-4 text-center text-sm text-checkout-warn-fg"><p className="font-semibold text-foreground">{t.caution}</p><p>{t.cautionBody}</p></div>
                  <button disabled={busy || trx.length < 6} className={cn("h-14 w-full rounded-full text-lg font-bold text-primary-foreground transition-opacity disabled:opacity-60", BTN[pr])}>{busy ? t.submitting : t.submit}</button>
                  {p.cancel_url && <a href={p.cancel_url} className="block text-center text-xs text-muted-foreground hover:underline">{t.back}</a>}
                </form>
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
