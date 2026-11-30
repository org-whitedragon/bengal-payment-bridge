import { createFileRoute } from "@tanstack/react-router";

// Android reader heartbeat: verifies the activation key and marks the device as online.
export const Route = createFileRoute("/api/v1/device/ping")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const g = await import("@/lib/gateway.server");
        const device = await g.authenticateDevice(request);
        if (!device) return Response.json({ ok: false, error: "invalid_key" }, { status: 401 });
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { data } = await supabaseAdmin.from("devices").select("name").eq("id", device.deviceId).maybeSingle();
        return Response.json({ ok: true, device_name: data?.name ?? "Device", server_time: new Date().toISOString() });
      },
    },
  },
});
