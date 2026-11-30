import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/v1/payments/$id")({
  server: { handlers: {
    OPTIONS: async () => (await import("@/lib/payment-api.server")).handleOptions(),
    GET: async ({ request, params }) => (await import("@/lib/payment-api.server")).handleGetPayment(request, params.id),
    // e.g. .../payments/create or .../payments/verify
    POST: async ({ request }) => (await import("@/lib/payment-api.server")).handleAnyPost(request),
  } },
});
