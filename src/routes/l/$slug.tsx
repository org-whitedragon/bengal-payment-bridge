import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { BrandShell } from "@/components/app/brand-shell";
import { bdt } from "@/components/app/shared";
import { getLink, payLink } from "@/lib/checkout.functions";

export const Route = createFileRoute("/l/$slug")({
  loader: ({ params }) => getLink({ data: { slug: params.slug } }),
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.link.title} — ${loaderData.merchant?.business_name}` : "Payment link";
    return { meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: t }, { name: "description", content: loaderData ? `Pay ${bdt(loaderData.link.amount)} with bKash, Nagad or Rocket` : "Payment link" }, { property: "og:title", content: t }, { property: "og:description", content: "Pay securely with bKash, Nagad or Rocket" }] };
  },
  component: LinkPage,
});

function LinkPage() {
  const d = Route.useLoaderData();
  const { slug } = Route.useParams();
  const pay = useServerFn(payLink);
  const nav = useNavigate();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  if (!d) return <div className="grid min-h-screen place-items-center text-muted-foreground">This payment link is not available.</div>;
  return (
    <BrandShell brand={d.merchant} testMode={d.link.mode === "test"}>
      <p className="text-sm text-muted-foreground">{d.link.title}</p>
      <p className="text-3xl font-bold">{bdt(d.link.amount)}</p>
      {d.link.description && <p className="mt-2 text-sm">{d.link.description}</p>}
      <form className="mt-6 space-y-3" onSubmit={async (e) => {
        e.preventDefault(); setBusy(true);
        try { const r = await pay({ data: { slug, customer_name: name || undefined, customer_phone: phone || undefined } }); void nav({ to: "/pay/$paymentId", params: { paymentId: r.id } }); }
        catch (err) { toast.error(err instanceof Error ? err.message : "Failed"); setBusy(false); }
      }}>
        <Input placeholder="Your name (optional)" value={name} onChange={(e) => setName(e.target.value)} />
        <Input placeholder="Phone (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
        <button disabled={busy} className="h-12 w-full rounded-lg bg-[var(--brand)] font-semibold text-primary-foreground disabled:opacity-50">{busy ? "Please wait…" : "Continue to payment"}</button>
      </form>
    </BrandShell>
  );
}
