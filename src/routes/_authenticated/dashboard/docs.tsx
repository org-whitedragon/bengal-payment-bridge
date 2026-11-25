import { createFileRoute } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { CopyButton, PageHeader } from "@/components/app/shared";

export const Route = createFileRoute("/_authenticated/dashboard/docs")({ component: Docs });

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

function Docs() {
  const base = typeof window !== "undefined" ? window.location.origin : "https://your-app";
  const create = {
    cURL: `curl -X POST ${base}/api/v1/payments \\
  -H "Authorization: Bearer sk_test_xxx" \\
  -H "Content-Type: application/json" \\
  -d '{"amount": 1250, "invoice_id": "INV-2049", "customer_phone": "01712345678",
       "success_url": "https://shop.com.bd/thanks", "cancel_url": "https://shop.com.bd/cart",
       "metadata": {"order_id": 2049}}'`,
    PHP: `<?php
$ch = curl_init("${base}/api/v1/payments");
curl_setopt_array($ch, [
  CURLOPT_POST => true,
  CURLOPT_RETURNTRANSFER => true,
  CURLOPT_HTTPHEADER => ["Authorization: Bearer " . getenv("GATEWAY_SECRET_KEY"), "Content-Type: application/json"],
  CURLOPT_POSTFIELDS => json_encode([
    "amount" => 1250, "invoice_id" => "INV-2049",
    "success_url" => "https://shop.com.bd/thanks",
  ]),
]);
$res = json_decode(curl_exec($ch), true);
header("Location: " . $res["checkout_url"]);`,
    "Node.js": `const res = await fetch("${base}/api/v1/payments", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.GATEWAY_SECRET_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ amount: 1250, invoice_id: "INV-2049", success_url: "https://shop.com.bd/thanks" }),
});
const { payment_id, checkout_url } = await res.json();
// redirect the customer to checkout_url`,
  };
  const verify = {
    cURL: `curl ${base}/api/v1/payments/{payment_id} -H "Authorization: Bearer sk_test_xxx"`,
    PHP: `$ch = curl_init("${base}/api/v1/payments/" . $paymentId);
curl_setopt($ch, CURLOPT_HTTPHEADER, ["Authorization: Bearer " . getenv("GATEWAY_SECRET_KEY")]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
$p = json_decode(curl_exec($ch), true);
if ($p["status"] === "COMPLETED") { /* fulfil order */ }`,
    "Node.js": `const p = await fetch(\`${base}/api/v1/payments/\${paymentId}\`, {
  headers: { Authorization: \`Bearer \${process.env.GATEWAY_SECRET_KEY}\` },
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
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return res.sendStatus(401);
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) return res.sendStatus(401); // replay guard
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
      <PageHeader title="Developer API" desc="REST + JSON. Authenticate with a secret key from API & webhooks." />
      <div className="space-y-6">
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Badge>POST</Badge><code className="font-mono">/api/v1/payments</code></CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Create a payment and redirect the customer to <code className="font-mono">checkout_url</code>. Fields: <code className="font-mono">amount</code> (required), <code className="font-mono">invoice_id, customer_name, customer_phone, description, success_url, cancel_url, metadata</code>. Payments expire after 30 minutes.</p><Snippets snippets={create} />
            <Code code={`201 Created\n{ "payment_id": "6f1c…", "checkout_url": "${base}/pay/6f1c…", "status": "pending", "amount": 1250, "mode": "test", "expires_at": "…" }`} /></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Badge variant="secondary">GET</Badge><code className="font-mono">/api/v1/payments/:id</code></CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Verify a payment server-side. Status is one of <code className="font-mono">PENDING, VERIFYING, COMPLETED, EXPIRED</code>.</p><Snippets snippets={verify} /></CardContent></Card>
        <Card><CardHeader><CardTitle className="text-base">Webhook: payment.completed</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Headers: <code className="font-mono">x-signature: sha256=HMAC_SHA256(secret, timestamp + "." + rawBody)</code>, <code className="font-mono">x-timestamp</code>, <code className="font-mono">x-event</code>. Always verify before fulfilling.</p>
            <Code code={`{ "id": "…", "event": "payment.completed", "created": 1795637400,\n  "data": { "payment_id": "…", "invoice_id": "INV-2049", "status": "COMPLETED", "amount": 1250, "currency": "BDT",\n            "provider": "bkash", "trx_id": "BK7Q2M9XA1", "sender": "01712345678", "mode": "live", "paid_at": "…", "metadata": {} } }`} />
            <Snippets snippets={webhook} /></CardContent></Card>
        <Card><CardHeader><CardTitle className="flex items-center gap-2 text-base"><Badge>POST</Badge><code className="font-mono">/api/v1/device/sync-sms</code></CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm"><p className="text-muted-foreground">Used by the forwarder app on your phone. Accepts one message or <code className="font-mono">{"{ messages: [...] }"}</code> (max 50). Only senders bKash/16247, NAGAD/16167 and 16216/Rocket are accepted; OTPs, PINs and any non-incoming-payment text are rejected and never stored. Duplicate TrxIDs return <code className="font-mono">duplicate</code>.</p><Snippets snippets={device} />
            <Code code={`{ "ok": true, "results": [ { "accepted": true, "provider": "bkash", "trx_id": "BK7Q2M9XA1", "amount": 1250, "result": "matched" },\n                          { "accepted": false, "reason": "sensitive_content" } ] }`} /></CardContent></Card>
      </div>
    </>
  );
}
