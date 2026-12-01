import { createFileRoute } from "@tanstack/react-router";
import { BillingView, billingQuery } from "@/components/app/billing-view";
export const Route = createFileRoute("/_authenticated/dashboard/add-funds")({
  loader: ({ context }) => context.queryClient.ensureQueryData(billingQuery),
  head: () => ({ meta: [{ title: "ডিপোজিট — AUTO PAY" }, { name: "description", content: "AUTO PAY ডিপোজিট ও সাবস্ক্রিপশন পরিচালনা" }, { property: "og:title", content: "ডিপোজিট — AUTO PAY" }, { property: "og:description", content: "AUTO PAY ডিপোজিট পরিচালনা" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <BillingView view="add-funds" />,
});
