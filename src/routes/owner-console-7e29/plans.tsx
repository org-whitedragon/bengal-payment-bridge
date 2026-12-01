import { createFileRoute } from "@tanstack/react-router";
import { OwnerBillingView, ownerBillingQuery } from "@/components/admin/billing-view";
import { adminState } from "@/lib/admin.functions";
export const Route = createFileRoute("/owner-console-7e29/plans")({
  loader: async ({ context }) => (await adminState()).authenticated ? context.queryClient.ensureQueryData(ownerBillingQuery) : null,
  head: () => ({ meta: [{ title: "প্ল্যান পরিচালনা — AUTO PAY Owner" }, { name: "description", content: "AUTO PAY ব্যক্তিগত প্ল্যান পরিচালনা" }, { property: "og:title", content: "প্ল্যান পরিচালনা — AUTO PAY Owner" }, { property: "og:description", content: "মালিকের প্ল্যান পরিচালনা" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Page,
});
function Page() { return Route.useLoaderData() === null ? null : <OwnerBillingView view="plans" />; }
