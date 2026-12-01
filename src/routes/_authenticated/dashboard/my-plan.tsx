import { createFileRoute } from "@tanstack/react-router";
import { BillingView, billingQuery } from "@/components/app/billing-view";
export const Route = createFileRoute("/_authenticated/dashboard/my-plan")({
  loader: ({ context }) => context.queryClient.ensureQueryData(billingQuery),
  head: () => ({ meta: [{ title: "আমার প্ল্যান — AUTO PAY" }, { name: "description", content: "AUTO PAY আমার প্ল্যান ও সাবস্ক্রিপশন পরিচালনা" }, { property: "og:title", content: "আমার প্ল্যান — AUTO PAY" }, { property: "og:description", content: "AUTO PAY আমার প্ল্যান পরিচালনা" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: () => <BillingView view="my-plan" />,
});
