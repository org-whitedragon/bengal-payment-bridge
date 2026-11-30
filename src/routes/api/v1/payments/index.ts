import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/payments/")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const { handleCreatePayment } = await import("@/lib/payment-api.server");
        return handleCreatePayment(request);
      },
    },
  },
});
