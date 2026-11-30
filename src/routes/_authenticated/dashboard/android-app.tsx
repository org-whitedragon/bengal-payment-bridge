import { createFileRoute, Link } from "@tanstack/react-router";
import { BellRing, KeyRound, ShieldCheck, Smartphone } from "lucide-react";
import type React from "react";
import { Card } from "@/components/ui/card";

export const Route = createFileRoute("/_authenticated/dashboard/android-app")({ head: () => ({ meta: [{"title": "অ্যান্ড্রয়েড রিডার — White Dragon Pay"}, {"name": "description", "content": "White Dragon Pay নোটিফিকেশন রিডার ডাউনলোড করুন।"}, {"property": "og:title", "content": "অ্যান্ড্রয়েড রিডার — White Dragon Pay"}, {"property": "og:description", "content": "White Dragon Pay নোটিফিকেশন রিডার ডাউনলোড করুন।"}, {"property": "og:type", "content": "website"}, {"name": "twitter:card", "content": "summary"}] }), component: AndroidApp });

const steps = [
  { icon: Smartphone, title: "Install the app", body: "Download and install the notification reader app on the Android phone that has your bKash, Nagad and Rocket SIM and apps." },
  { icon: BellRing, title: "Allow notification access", body: "Open the app and tap the three buttons: allow notification access, allow SMS, and turn off battery optimisation so it keeps running." },
  { icon: KeyRound, title: "Enter the activation key", body: "Go to Devices, add the phone, then paste its activation key into the app and tap Save & Activate. Reading starts immediately." },
  { icon: ShieldCheck, title: "Payments approve themselves", body: "When money arrives, the app sends the TrxID and amount. If a customer entered the same TrxID, the payment is approved and your client is notified." },
];

const APK_URL = "/downloads/white-dragon-pay.apk";

async function downloadApk(e: React.MouseEvent<HTMLAnchorElement>) {
  e.preventDefault();
  try {
    const res = await fetch(APK_URL, { credentials: "include" });
    if (!res.ok) throw new Error(String(res.status));
    const blob = new Blob([await res.arrayBuffer()], { type: "application/vnd.android.package-archive" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "white-dragon-pay.apk";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
  } catch {
    window.open(APK_URL, "_blank");
  }
}

function AndroidApp() {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  return (
    <>
      <h1 className="mb-6 text-5xl font-bold tracking-tight">Android App</h1>
      <Card className="mb-6 border-border/60 p-6">
        <p className="text-lg font-semibold">Notification Reader</p>
        <p className="mt-1 text-sm text-muted-foreground">Android 6.0 or newer. Install it on the phone that receives your bKash, Nagad and Rocket money. If Android warns about an unknown source, allow it once for your browser.</p>
        <a href={APK_URL} download="white-dragon-pay.apk" onClick={downloadApk} className="mt-4 inline-block rounded-lg bg-primary px-5 py-2.5 font-semibold text-primary-foreground hover:opacity-90">Download APK</a>
      </Card>
      <div className="grid gap-5 md:grid-cols-2">
        {steps.map((s, i) => (
          <Card key={s.title} className="flex gap-4 border-border/60 p-5">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary"><s.icon className="size-6" /></span>
            <div><p className="font-semibold">{i + 1}. {s.title}</p><p className="mt-1 text-sm text-muted-foreground">{s.body}</p></div>
          </Card>
        ))}
      </div>
      <Card className="mt-6 border-border/60 p-5">
        <p className="font-semibold">For the app developer</p>
        <p className="mt-1 text-sm text-muted-foreground">The app sends each message to <code className="font-mono">POST {origin}/api/v1/device/sync-sms</code> with header <code className="font-mono">Authorization: Bearer &lt;activation key&gt;</code> and body <code className="font-mono">{`{ "sender": "bKash", "body": "...", "timestamp": "..." }`}</code>. See <Link to="/dashboard/docs" className="text-primary underline">Developer Docs</Link>.</p>
      </Card>
    </>
  );
}
