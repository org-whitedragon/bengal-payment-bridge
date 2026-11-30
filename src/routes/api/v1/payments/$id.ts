import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/v1/payments/$id")({
  server: {
    handlers: {
      GET: async ({ request, params }) => {
        const { handleGetPayment } = await import("@/lib/payment-api.server");
        return handleGetPayment(request, params.id);
      },
    },
  },
});
