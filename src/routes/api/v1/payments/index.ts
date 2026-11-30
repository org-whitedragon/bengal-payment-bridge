import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod";

const schema = z.object({
  amount: z.number().positive().max(1_000_000),
  invoice_id: z.string().max(100).optional(),
  customer_name: z.string().max(100).optional(),
  customer_phone: z.string().max(20).optional(),
  description: z.string().max(300).optional(),
  success_url: z.string().url().max(500).optional(),
  cancel_url: z.string().url().max(500).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const Route = createFileRoute("/api/v1/payments/")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const g = await import("@/lib/gateway.server");
        const auth = await g.authenticateApiKey(request);
        if (!auth) return Response.json({ error: "invalid_api_key" }, { status: 401 });
        const parsed = schema.safeParse(await request.json().catch(() => null));
        if (!parsed.success) return Response.json({ error: "invalid_payload", issues: parsed.error.issues }, { status: 422 });
        if (auth.brandId) {
          const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
          const { data: b } = await supabaseAdmin.from("brands").select("active").eq("id", auth.brandId).single();
          if (!b?.active) return Response.json({ error: "brand_inactive" }, { status: 403 });
        }
        const p = await g.createPayment(auth.merchantId, auth.mode, { ...parsed.data, brand_id: auth.brandId });
        const url = await g.checkoutUrl(auth.merchantId, p.id, new URL(request.url).origin, auth.brandId);
        return Response.json({ payment_id: p.id, checkout_url: url, status: p.status, amount: Number(p.amount), mode: p.mode, expires_at: p.expires_at }, { status: 201 });
      },
    },
  },
});
