import { createFileRoute } from "@tanstack/react-router";

// Deeper paths that plugins append to the base URL, e.g. .../payments/api/checkout-v2
export const Route = createFileRoute("/api/public/v1/payments/$")({
  server: { handlers: {
    OPTIONS: async () => (await import("@/lib/payment-api.server")).handleOptions(),
    POST: async ({ request }) => (await import("@/lib/payment-api.server")).handleAnyPost(request),
  } },
});
