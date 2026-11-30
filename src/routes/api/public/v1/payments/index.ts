import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/v1/payments/")({
  server: { handlers: {
    OPTIONS: async () => (await import("@/lib/payment-api.server")).handleOptions(),
    POST: async ({ request }) => (await import("@/lib/payment-api.server")).handleCreatePayment(request),
  } },
});
