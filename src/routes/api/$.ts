import { createFileRoute } from "@tanstack/react-router";

// Any other /api/* POST (e.g. /api/checkout-v2, /api/verify-payment) so plugins work with just the domain.
export const Route = createFileRoute("/api/$")({
  server: { handlers: {
    OPTIONS: async () => (await import("@/lib/payment-api.server")).handleOptions(),
    POST: async ({ request }) => (await import("@/lib/payment-api.server")).handleAnyPost(request),
    GET: async () => Response.json({ status: false, error: "not_found" }, { status: 404 }),
  } },
});
