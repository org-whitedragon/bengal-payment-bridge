import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/payments/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const g = await import("@/lib/gateway.server");
        const auth = await g.authenticateApiKey(request);
        if (!auth) return Response.json({ error: "invalid_api_key" }, { status: 401 });
        if (!/^[0-9a-f-]{36}$/i.test(params.id)) return Response.json({ error: "not_found" }, { status: 404 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin.from("payments").select("*").eq("id", params.id).eq("merchant_id", auth.merchantId).maybeSingle();
        if (!data) return Response.json({ error: "not_found" }, { status: 404 });
        return Response.json({ ...g.publicPayment(data), amount: Number(data.amount), status: data.status === "paid" ? "COMPLETED" : data.status.toUpperCase() });
      },
    },
  },
});
