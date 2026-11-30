import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, BadgeCheck, BellRing, Building2, Code2, Repeat, ShieldCheck, Smartphone, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/app/logo";

export const Route = createFileRoute("/")({
  // Plugins given only the domain as base URL POST here; treat it as payment creation.
  server: { handlers: {
    OPTIONS: async () => (await import("@/lib/payment-api.server")).handleOptions(),
    POST: async ({ request }) => (await import("@/lib/payment-api.server")).handleAnyPost(request),
  } },
  head: () => ({
    meta: [
      { title: "White Dragon Pay — bKash, Nagad, Rocket অটোমেটেড পেমেন্ট গেটওয়ে" },
      { name: "description", content: "নিজের ব্র্যান্ডে বিকাশ, নগদ, রকেট পেমেন্ট নিন। TrxID অটো ভেরিফাই, নম্বর রোটেশন ও সাইন করা ওয়েবহুক।" },
      { property: "og:title", content: "White Dragon Pay — অটোমেটেড MFS পেমেন্ট গেটওয়ে" },
      { property: "og:description", content: "নিজের ব্র্যান্ডে বিকাশ, নগদ, রকেট পেমেন্ট নিন, অর্ডার কনফার্ম হবে অটোমেটিক।" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Landing,
});

const features = [
  { icon: Zap, t: "সেকেন্ডে অটো ভেরিফিকেশন", d: "কাস্টমারের দেওয়া TrxID, টাকার পরিমাণ ও সময় মিলিয়ে পেমেন্ট নিজে থেকেই কনফার্ম হয়।" },
  { icon: ShieldCheck, t: "নিরাপদ নোটিফিকেশন রিডার", d: "শুধু বিকাশ, নগদ, রকেটের টাকা আসার মেসেজ পড়ে। OTP ও ব্যক্তিগত SMS কখনো সেভ হয় না।" },
  { icon: Repeat, t: "নম্বর পুল ও সিম সুইচার", d: "প্রতিটি নম্বরের দৈনিক লিমিট সেট করুন। লিমিট পূর্ণ হলে পরের নম্বর অটো দেখাবে।" },
  { icon: Building2, t: "একাধিক ব্র্যান্ড", d: "প্রতিটি ক্লায়েন্টের জন্য আলাদা ব্র্যান্ড, আলাদা API কী, আলাদা নম্বর।" },
  { icon: BellRing, t: "সাইন করা ওয়েবহুক", d: "পেমেন্ট সম্পন্ন হলেই আপনার সার্ভারে HMAC-SHA256 সাইন করা কলব্যাক যায়।" },
  { icon: Code2, t: "সহজ API সংযোগ", d: "cURL, PHP ও Node.js কোড কপি করে কয়েক মিনিটে ওয়েবসাইটে যুক্ত করুন।" },
];

const steps = [
  { n: "০১", t: "অ্যাকাউন্ট খুলুন", d: "ফ্রি রেজিস্টার করে ড্যাশবোর্ডে ঢুকুন।" },
  { n: "০২", t: "ফোন কানেক্ট করুন", d: "অ্যান্ড্রয়েড অ্যাপে Activation Key বসান।" },
  { n: "০৩", t: "নম্বর ও ব্র্যান্ড যোগ করুন", d: "নিজের বিকাশ, নগদ, রকেট নম্বর দিন।" },
  { n: "০৪", t: "পেমেন্ট নিন", d: "সংযোগ গাইড দিয়ে সাইটে গেটওয়ে যুক্ত করুন।" },
];

function Landing() {
  return (
    <div className="dark min-h-screen bg-background text-foreground">
      <div className="relative overflow-hidden">
        <div className="pointer-events-none absolute -top-40 left-1/2 h-[500px] w-[900px] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl" />
        <header className="relative mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
          <Logo />
          <div className="flex gap-2">
            <Button asChild variant="ghost"><Link to="/auth">লগইন</Link></Button>
            <Button asChild><Link to="/auth">সাইন আপ</Link></Button>
          </div>
        </header>
        <section className="relative mx-auto grid max-w-6xl items-center gap-12 px-6 pb-20 pt-12 lg:grid-cols-2">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">
              <BadgeCheck className="size-3.5" /> বিকাশ · নগদ · রকেট · উপায়
            </p>
            <h1 className="mt-5 text-4xl font-bold leading-tight tracking-tight md:text-6xl">
              মোবাইল ব্যাংকিং পেমেন্ট, <span className="text-primary">এখন সম্পূর্ণ অটোমেটিক।</span>
            </h1>
            <p className="mt-5 max-w-lg text-lg text-muted-foreground">
              নিজের নম্বরে সরাসরি টাকা নিন, নিজের ব্র্যান্ডের চেকআউট পেজে। কাস্টমার TrxID দিলেই পেমেন্ট ভেরিফাই হয়ে অর্ডার কনফার্ম হয়ে যায়।
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button asChild size="lg"><Link to="/auth">ফ্রি অ্যাকাউন্ট খুলুন <ArrowRight /></Link></Button>
              <Button asChild size="lg" variant="outline"><Link to="/auth">লগইন করুন</Link></Button>
            </div>
          </div>
          <div className="rounded-2xl border bg-card p-5 shadow-2xl">
            <div className="rounded-xl bg-muted p-4 font-mono text-xs leading-relaxed">
              <p className="text-muted-foreground"># নতুন পেমেন্ট নোটিফিকেশন</p>
              <p>bKash: You have received Tk 1,250.00 from 017XXXXXXXX.</p>
              <p>TrxID <span className="text-primary">BK7Q2M9XA1</span></p>
              <p className="mt-3 text-muted-foreground"># ম্যাচ হয়েছে → ওয়েবহুক পাঠানো হয়েছে</p>
              <p><span className="text-primary">POST</span> https://shop.com.bd/ipn</p>
            </div>
            <div className="mt-4 flex items-center justify-between rounded-xl border p-4">
              <div><p className="text-sm text-muted-foreground">অর্ডার #INV-2049</p><p className="text-2xl font-bold">৳১,২৫০</p></div>
              <span className="rounded-full bg-primary/15 px-3 py-1 text-xs font-semibold text-primary">সম্পন্ন</span>
            </div>
          </div>
        </section>
      </div>
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="text-center text-3xl font-bold">কেন White Dragon Pay?</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {features.map((f) => (
            <div key={f.t} className="rounded-xl border bg-card p-6 transition-colors hover:border-primary/50">
              <div className="flex size-11 items-center justify-center rounded-lg bg-primary/15"><f.icon className="size-5 text-primary" /></div>
              <h3 className="mt-4 font-semibold">{f.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground">{f.d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <h2 className="text-center text-3xl font-bold">৪ ধাপে শুরু করুন</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-4">
          {steps.map((s) => (
            <div key={s.n} className="rounded-xl border bg-card p-6">
              <p className="text-3xl font-bold text-primary">{s.n}</p>
              <h3 className="mt-3 font-semibold">{s.t}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{s.d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-6xl px-6 pb-20">
        <div className="rounded-2xl border border-primary/30 bg-primary/10 p-10 text-center">
          <Smartphone className="mx-auto size-8 text-primary" />
          <h2 className="mt-4 text-3xl font-bold">আজই পেমেন্ট নেওয়া শুরু করুন</h2>
          <p className="mx-auto mt-3 max-w-xl text-muted-foreground">কোনো সেটআপ ফি নেই। অ্যাকাউন্ট খুলে কয়েক মিনিটেই চালু করুন।</p>
          <div className="mt-6 flex justify-center gap-3">
            <Button asChild size="lg"><Link to="/auth">সাইন আপ <ArrowRight /></Link></Button>
            <Button asChild size="lg" variant="outline"><Link to="/auth">লগইন</Link></Button>
          </div>
        </div>
      </section>
      <footer className="border-t py-6 text-center text-sm text-muted-foreground">© {new Date().getFullYear()} White Dragon Pay</footer>
    </div>
  );
}
