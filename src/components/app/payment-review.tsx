import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { Check, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { reviewMerchantPayment, reviewOwnerPayment } from "@/lib/billing.functions";
import { bdt } from "./shared";

export function PaymentReview({ id, amount, owner = false }: { id: string; amount: number; owner?: boolean }) {
  const [decision, setDecision] = useState<boolean | null>(null), [note, setNote] = useState(""), [busy, setBusy] = useState(false), [error, setError] = useState("");
  const merchantReview = useServerFn(reviewMerchantPayment), ownerReview = useServerFn(reviewOwnerPayment), qc = useQueryClient();
  return <><div className="flex gap-2"><Button size="sm" variant="outline" className="text-primary" onClick={() => { setDecision(true); setError(""); setNote(""); }}><Check className="size-4" />Approve</Button><Button size="icon" variant="outline" className="size-8 text-destructive" aria-label="পেমেন্ট প্রত্যাখ্যান" title="প্রত্যাখ্যান" onClick={() => { setDecision(false); setError(""); setNote(""); }}><X className="size-4" /></Button></div><Dialog open={decision !== null} onOpenChange={o => { if (!o && !busy) setDecision(null); }}><DialogContent><DialogHeader><DialogTitle>{decision ? "পেমেন্ট অনুমোদন" : "পেমেন্ট প্রত্যাখ্যান"} · {bdt(amount)}</DialogTitle></DialogHeader><p className="text-sm text-warning">{decision ? "টাকা সত্যিই পেয়েছেন নিশ্চিত হয়ে অনুমোদন দিন। অনুমোদনের পর আর বাতিল করা যাবে না।" : "প্রত্যাখ্যানের কারণ লিখুন।"}</p><label htmlFor={`note-${id}`} className="text-sm">যাচাইয়ের বিবরণ</label><Textarea id={`note-${id}`} value={note} onChange={e => setNote(e.target.value)} maxLength={500} placeholder="টাকা পাওয়ার প্রমাণ / প্রত্যাখ্যানের কারণ" />{error && <p role="alert" className="text-sm text-destructive">{error}</p>}<Button disabled={busy || note.trim().length < 3} variant={decision ? "default" : "destructive"} onClick={async () => { if (decision === null) return; setBusy(true); try { const fn = owner ? ownerReview : merchantReview; await fn({ data: { id, approve: decision, note } }); await Promise.all([qc.invalidateQueries({ queryKey: ["owner-billing"] }), qc.invalidateQueries({ queryKey: ["owner-admin"] }), qc.invalidateQueries({ queryKey: ["payments"] }), qc.invalidateQueries({ queryKey: ["billing"] })]); setDecision(null); toast.success("পেমেন্ট নিষ্পত্তি হয়েছে"); } catch(e) { setError(e instanceof Error ? e.message : "নিষ্পত্তি করা যায়নি"); } finally { setBusy(false); } }}>{busy ? "অপেক্ষা করুন…" : decision ? "টাকা পাওয়া নিশ্চিত — অনুমোদন" : "প্রত্যাখ্যান নিশ্চিত করুন"}</Button></DialogContent></Dialog></>;
}