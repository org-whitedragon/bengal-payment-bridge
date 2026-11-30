import { createFileRoute } from "@tanstack/react-router";
import { CheckoutView, checkoutQuery } from "@/components/app/checkout-view";

export const Route = createFileRoute("/pay/$paymentId")({
  loader: ({ context, params }) => context.queryClient.ensureQueryData(checkoutQuery(params.paymentId)),
  head: ({ loaderData }) => {
    const name = loaderData?.brand?.name ?? loaderData?.merchant?.business_name ?? "Checkout";
    return { meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: `Pay ${name}` }, { name: "description", content: `Secure mobile payment to ${name}` }, { property: "og:title", content: `Pay ${name}` }, { property: "og:description", content: `Secure mobile payment to ${name}` }, { name: "robots", content: "noindex" }] };
  },
  errorComponent: () => <div className="grid min-h-screen place-items-center text-muted-foreground">This payment link is invalid.</div>,
  notFoundComponent: () => <div className="grid min-h-screen place-items-center text-muted-foreground">Payment not found.</div>,
  component: Page,
});

function Page() {
  const { paymentId } = Route.useParams();
  return <CheckoutView paymentId={paymentId} initial={Route.useLoaderData()} />;
}
