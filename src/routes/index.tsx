import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BellRing, Code2, Repeat, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/logo";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "White Dragon Pay — Automated bKash, Nagad & Rocket gateway" },
      { name: "description", content: "White-label MFS payment gateway: branded checkout, automatic TrxID matching, number pool rotation and signed webhooks." },
      { property: "og:title", content: "White Dragon Pay — Automated MFS payment gateway" },
      { property: "og:description", content: "Branded checkout, automatic TrxID matching and signed webhooks for bKash, Nagad and Rocket." },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Zap, t: "Instant auto-matching", d: "Customer TrxID is matched against verified device notifications in seconds — amount, provider and time window checked." },
  { icon: ShieldCheck, t: "Zero-trust SMS ingestion", d: "Only incoming bKash, Nagad and Rocket payments are accepted. OTPs and personal messages are rejected and never stored." },
  { icon: Repeat, t: "Number pool & SIM switcher", d: "Set a daily limit per number. When one fills up, checkout automatically shows the next one." },
  { icon: BellRing, t: "HMAC-signed webhooks", d: "Every completed payment fires a SHA-256 signed callback to your server with full delivery logs." },
  { icon: Smartphone, t: "Your brand at checkout", d: "Logo, name, colours and your own domain — customers never see ours." },
  { icon: Code2, t: "Developer-first API", d: "Live & test keys, a sandbox simulator and copy-paste snippets for cURL, PHP and Node.js." },
];

function Landing() {
  return (
    <div className="min-h-screen" style={{ backgroundImage: "var(--gradient-hero)" }}>
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <Logo />
        <div className="flex gap-2">
          <Button asChild variant="ghost"><Link to="/auth">Sign in</Link></Button>
          <Button asChild><Link to="/auth">Get started</Link></Button>
        </div>
      </header>
      <section className="mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-12 lg:grid-cols-2">
        <div>
          <p className="inline-flex rounded-full border bg-card px-3 py-1 font-mono text-xs text-muted-foreground">bKash · Nagad · Rocket · Upay</p>
          <h1 className="mt-5 text-5xl font-bold leading-[1.05] tracking-tight md:text-6xl">Mobile money payments that <span className="text-primary">verify themselves.</span></h1>
          <p className="mt-5 max-w-lg text-lg text-muted-foreground">A white-label gateway for Bangladeshi merchants. Customers pay to your personal or merchant number — we match the TrxID and confirm the order automatically.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg"><Link to="/auth">Create merchant account <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/auth">Try the sandbox</Link></Button>
          </div>
        </div>
        <div className="rounded-2xl border bg-card p-5 shadow-xl">
          <div className="rounded-xl bg-sidebar p-4 font-mono text-xs leading-relaxed text-sidebar-foreground">
            <p className="text-sidebar-foreground/50"># incoming device notification</p>
            <p>bKash: You have received Tk 1,250.00 from 017XXXXXXXX.</p>
            <p>TrxID <span className="text-sidebar-primary">BK7Q2M9XA1</span> at 25/11/2026</p>
            <p className="mt-3 text-sidebar-foreground/50"># matched → webhook sent</p>
            <p><span className="text-sidebar-primary">POST</span> https://shop.com.bd/ipn</p>
            <p>x-signature: sha256=9f2c…e41b</p>
            <p>{`{ "event": "payment.completed", "status": "COMPLETED" }`}</p>
          </div>
          <div className="mt-4 flex items-center justify-between rounded-xl border p-4">
            <div><p className="text-sm text-muted-foreground">Order #INV-2049</p><p className="text-2xl font-bold">৳1,250</p></div>
            <span className="rounded-full bg-success px-3 py-1 text-xs font-semibold text-success-foreground">COMPLETED</span>
          </div>
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-4 md:grid-cols-3">
          {features.map((f) => (
            <div key={f.t} className="rounded-xl border bg-card p-6">
              <f.icon className="size-6 text-primary" />
              <h3 className="mt-4 font-semibold">{f.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
