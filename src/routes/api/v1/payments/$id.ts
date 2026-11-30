import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/payments/$id")({
  server: { handlers: {
    OPTIONS: async () => (await import("@/lib/payment-api.server")).handleOptions(),
    GET: async ({ request, params }) => (await import("@/lib/payment-api.server")).handleGetPayment(request, params.id),
    POST: async ({ request }) => (await import("@/lib/payment-api.server")).handleAnyPost(request),
  } },
});
