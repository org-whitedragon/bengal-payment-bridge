import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CopyButton, PageHeader } from "@/components/app/shared";
import { GatewayDetails } from "@/components/app/gateway-details";
import { GATEWAY_ORIGIN, PAYMENT_ENDPOINT, lovableIntegrationPrompt } from "@/lib/gateway-integration";

export const Route = createFileRoute("/_authenticated/dashboard/docs")({ component: Docs, head: () => ({ meta: [
  { title: "সংযোগ গাইড — White Dragon Pay" }, { name: "description", content: "Lovable, কাস্টম সাইট ও PHP-তে নিরাপদ পেমেন্ট সংযোগের গাইড ও কোড।" },
  { property: "og:title", content: "পেমেন্ট সংযোগ গাইড — White Dragon Pay" }, { property: "og:description", content: "API URL, Lovable প্রম্পট ও নিরাপদ পেমেন্ট যাচাই।" },
  { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" },
] }) });

function Code({ code }: { code: string }) {
  return (
    <div className="relative">
      <pre className="overflow-x-auto rounded-lg bg-sidebar p-4 font-mono text-xs leading-relaxed text-sidebar-foreground">{code}</pre>
      <div className="absolute right-2 top-2"><CopyButton value={code} /></div>
    </div>
  );
}

function Snippets({ snippets }: { snippets: Record<string, string> }) {
  const keys = Object.keys(snippets);
  return (
    <Tabs defaultValue={keys[0] ?? ""}>
      <TabsList>{keys.map((k) => <TabsTrigger key={k} value={k}>{k}</TabsTrigger>)}</TabsList>
      {keys.map((k) => <TabsContent key={k} value={k}><Code code={snippets[k] ?? ""} /></TabsContent>)}
    </Tabs>
  );
}


const tanstackExample = `// Server function: keep WHITE_DRAGON_API_KEY in managed Secrets.
import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";

export const beginPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ orderId: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    // Adapt table/column names to YOUR site's order schema.
    const { data: order } = await context.supabase.from("orders")
      .select("id, total, status").eq("id", data.orderId)
      .eq("user_id", context.userId).single();
    if (!order || order.status !== "pending") throw new Error("Order unavailable");
    const key = process.env["WHITE_DRAGON_API_KEY"];
    if (!key) throw new Error("Gateway is not configured");
    const response = await fetch("${PAYMENT_ENDPOINT}", {
      method: "POST",
      headers: { Authorization: "Bearer " + key, "Content-Type": "application/json" },
      body: JSON.stringify({ amount: Number(order.total), invoice_id: order.id }),
    });
    if (!response.ok) throw new Error("Payment creation failed");
    const payment = await response.json();
    // Save payment_id against the order before redirecting.
    const { error } = await context.supabase.from("orders")
      .update({ gateway_payment_id: payment.payment_id })
      .eq("id", order.id).eq("user_id", context.userId);
    if (error) throw new Error("Cannot save payment reference");
    return { checkout_url: payment.checkout_url };
  });

// Component: useServerFn(beginPayment)({ data: { orderId } });
// Redirect to returned checkout_url. Verify via server-side GET before fulfilment.
// Configure success/cancel URLs and editable gateway settings for your site.`;

function Docs() {
  const base = GATEWAY_ORIGIN;
  const create = {
    cURL: `curl -X POST ${PAYMENT_ENDPOINT} \\
  -H "Authorization: Bearer $WHITE_DRAGON_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"amount": 1250, "invoice_id": "INV-2049", "customer_phone": "01712345678",
       "success_url": "https://shop.com.bd/thanks", "cancel_url": "https://shop.com.bd/cart",
       "metadata": {"order_id": 2049}}'`,
    PHP: `<?php
$ch = curl_init("${PAYMENT_ENDPOINT}");
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => ["Authorization: Bearer " . getenv("WHITE_DRAGON_API_KEY"), "Content-Type: application/json"],
  CURLOPT_POSTFIELDS => json_encode([
    "amount" => 1250, "invoice_id" => "INV-2049",
    "success_url" => "https://shop.com.bd/thanks",
  ]),
]);
$res = json_decode(curl_exec($ch), true);
header("Location: " . $res["checkout_url"]);`,
    "Node.js": `const res = await fetch("${PAYMENT_ENDPOINT}", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env["WHITE_DRAGON_API_KEY"]}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ amount: 1250, invoice_id: "INV-2049", success_url: "https://shop.com.bd/thanks" }),
});
const { payment_id, checkout_url } = await res.json();
// redirect the customer to checkout_url`,
  };
  const verify = {
    cURL: `curl ${PAYMENT_ENDPOINT}/{payment_id} -H "Authorization: Bearer $WHITE_DRAGON_API_KEY"`,
    PHP: `$ch = curl_init("${PAYMENT_ENDPOINT}/" . $paymentId);
curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer " . getenv("WHITE_DRAGON_API_KEY")]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$p = json_decode(curl_exec($ch), true);
if ($p["status"] === "COMPLETED") { /* fulfil order */ }`,
    "Node.js": `const p = await fetch(\`${PAYMENT_ENDPOINT}/\${paymentId}\`, {
  headers: { Authorization: \`Bearer \${process.env["WHITE_DRAGON_API_KEY"]}\` },
}).then((r) => r.json());
if (p.status === "COMPLETED") { /* fulfil order */ }`,
  };
  const webhook = {
    "Node.js": `import crypto from "node:crypto";

app.post("/payment/ipn", express.raw({ type: "application/json" }), (req, res) => {
  const ts = req.header("x-timestamp");
  const sig = req.header("x-signature")?.replace("sha256=", "") ?? "";
  const expected = crypto.createHmac("sha256", process.env.GATEWAY_WEBHOOK_SECRET)
    .update(\`\${ts}.\${req.body}\`).digest("hex");
  if (!/^[a-f0-9]{64}$/.test(sig) || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return res.sendStatus(401);
  if (!ts || !/^[0-9]+$/.test(ts) || Math.abs(Date.now() / 1000 - Number(ts)) > 300) return res.sendStatus(401); // replay guard
  const event = JSON.parse(req.body);
  if (event.event === "payment.completed") { /* mark order event.data.invoice_id paid */ }
  res.sendStatus(200);
});`,
    PHP: `<?php
$body = file_get_contents("php://input");
$ts = $_SERVER["HTTP_X_TIMESTAMP"];
$sig = str_replace("sha256=", "", $_SERVER["HTTP_X_SIGNATURE"]);
$expected = hash_hmac("sha256", $ts . "." . $body, getenv("GATEWAY_WEBHOOK_SECRET"));
if (!hash_equals($expected, $sig) || abs(time() - (int)$ts) > 300) { http_response_code(401); exit; }
$event = json_decode($body, true);
if ($event["event"] === "payment.completed") { /* mark order paid */ }
http_response_code(200);`,
  };
  const device = {
    cURL: `curl -X POST ${base}/api/v1/device/sync-sms \\
  -H "Authorization: Bearer dev_xxx" \\
  -H "Content-Type: application/json" \\
  -d '{"messages": [{"sender": "bKash", "timestamp": "2026-11-25T19:30:00+06:00",
       "body": "You have received Tk 1,250.00 from 01712345678. ... TrxID BK7Q2M9XA1 at 25/11/2026 19:30"}]}'`,
  };
  return (
    <>
      <PageHeader title="পেমেন্ট সংযোগ গাইড" />
      <GatewayDetails />
      <section className="mb-8 space-y-5 border-b pb-6">
        <h2 className="text-xl font-semibold">Lovable ও কাস্টম সাইট</h2>
        <p className="text-sm text-muted-foreground">প্রথমবার সংযোগ তৈরি করতে হবে। অন্য গেটওয়ের API Key ঘরে এই কী বসালেই কাজ করবে না; অনুরোধ ও যাচাইয়ের নিয়মও মিলতে হবে। Header ও payment_url সাপোর্ট মানেই অন্য প্লাগইনের সাথে পূর্ণ সামঞ্জস্য নয়।</p>
        <Code code={lovableIntegrationPrompt()} />
        <h3 className="font-semibold">ক্লায়েন্টের অ্যাডমিন সেটিংস</h3>
        <dl className="grid gap-3 text-sm sm:grid-cols-2">
          <div><dt className="font-medium">Gateway name ও Enabled</dt><dd className="text-muted-foreground">সাইটে দেখানো নাম ও পেমেন্ট চালু/বন্ধ।</dd></div>
          <div><dt className="font-medium">API Endpoint ও API Key</dt><dd className="text-muted-foreground">অনুমোদিত HTTPS ঠিকানা; কী গোপনভাবে রাখুন ও প্রয়োজনে বদলান।</dd></div>
          <div><dt className="font-medium">Success / Cancel URL</dt><dd className="text-muted-foreground">কাস্টমার পেমেন্ট শেষে কোথায় ফিরবে।</dd></div>
          <div><dt className="font-medium">Webhook / IPN</dt><dd className="text-muted-foreground">API & webhooks পেজে ক্লায়েন্টের callback URL সেট করুন; signature যাচাই করুন।</dd></div>
        </dl>
        <h3 className="font-semibold">কী পরিবর্তন</h3>
        <p className="text-sm text-muted-foreground">Brands-এর New key দিয়ে বদলালে পুরোনো কী বন্ধ হবে। নতুন কী ক্লায়েন্টের নিরাপদ সেটিংসে বসান। গোপন কী চ্যাটে, ব্রাউজার কোডে বা localStorage-এ রাখবেন না।</p>
        <h3 className="font-semibold">TanStack Start · শুধু সার্ভারে</h3>
        <Code code={tanstackExample} />
      </section>
      <div className="space-y-6">
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Badge>POST</Badge><code className="break-all font-mono">/api/public/v1/payments</code></CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Create a payment and redirect the customer to <code className="font-mono">checkout_url</code>. Fields: <code className="font-mono">amount</code> (required), <code className="font-mono">invoice_id, customer_name, customer_phone, description, success_url, cancel_url, metadata</code>. Payments expire after 30 minutes.</p><Snippets snippets={create} />
            <Code code={`201 Created\n{ "payment_id": "6f1c…", "checkout_url": "${base}/pay/6f1c…", "payment_url": "${base}/pay/6f1c…", "status": "pending", "amount": 1250, "mode": "test", "expires_at": "…" }`} /></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Badge variant="secondary">GET</Badge><code className="break-all font-mono">/api/public/v1/payments/:id</code></CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Verify a payment server-side. Status is one of <code className="font-mono">PENDING, VERIFYING, COMPLETED, EXPIRED</code>.</p><Snippets snippets={verify} /></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Webhook: payment.completed</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Headers: <code className="font-mono">x-signature: sha256=HMAC_SHA256(secret, timestamp + "." + rawBody)</code>, <code className="font-mono">x-timestamp</code>, <code className="font-mono">x-event</code>. Always verify before fulfilling.</p>
            <Code code={`{ "id": "…", "event": "payment.completed", "created": 1795637400,\n  "data": { "payment_id": "…", "invoice_id": "INV-2049", "status": "COMPLETED", "amount": 1250, "currency": "BDT",\n            "provider": "bkash", "trx_id": "BK7Q2M9XA1", "sender": "01712345678", "mode": "live", "paid_at": "…", "metadata": {} } }`} />
            <Snippets snippets={webhook} /></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Badge>POST</Badge><code className="font-mono">/api/v1/device/sync-sms</code></CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Used by the forwarder app on your phone. Accepts one message or <code className="font-mono">{"{ messages: [...] }"}</code> (max 50). Only bKash, Nagad and Rocket payment senders are accepted; OTPs, PINs and any non-incoming-payment text are rejected and never stored. Duplicate TrxIDs return <code className="font-mono">duplicate</code>.</p><Snippets snippets={device} />
            <Code code={`{ "ok": true, "results": [ { "accepted": true, "provider": "bkash", "trx_id": "BK7Q2M9XA1", "amount": 1250, "result": "matched" },\n                          { "accepted": false, "reason": "sensitive_content" } ] }`} /></CardContent></Card>
      </div>
    </>
  );
}
