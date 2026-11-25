import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";
import { parseMfsSms } from "@/lib/sms-parser";

const msg = z.object({
  sender: z.string().min(1).max(40),
  body: z.string().min(1).max(1000),
  timestamp: z.union([z.string().max(40), z.number()]).optional(),
});
const schema = z.union([msg, z.object({ messages: z.array(msg).min(1).max(50) })]);

export const Route = createFileRoute("/api/v1/device/sync-sms")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const g = await import("@/lib/gateway.server");
        const device = await g.authenticateDevice(request);
        if (!device) return Response.json({ error: "unauthorized" }, { status: 401 });
        let json: unknown;
        try {
          json = await request.json();
        } catch {
          return Response.json({ error: "invalid_json" }, { status: 400 });
        }
        const parsed = schema.safeParse(json);
        if (!parsed.success) return Response.json({ error: "invalid_payload" }, { status: 422 });
        const list = "messages" in parsed.data ? parsed.data.messages : [parsed.data];
        const results = [];
        for (const m of list) {
          const r = parseMfsSms({ sender: m.sender, body: m.body, timestamp: m.timestamp ?? null });
          // Rejected messages are dropped immediately; their content is never stored or echoed.
          if (!r.ok) {
            results.push({ accepted: false, reason: r.reason });
            continue;
          }
          const ing = await g.ingestTransaction({ merchantId: device.merchantId, deviceId: device.deviceId, tx: r.data, simulated: false });
          results.push({ accepted: true, provider: r.data.provider, trx_id: r.data.trx_id, amount: r.data.amount, result: ing.status });
        }
        return Response.json({ ok: true, results });
      },
    },
  },
});
