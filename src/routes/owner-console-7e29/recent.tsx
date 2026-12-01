import { createFileRoute } from "@tanstack/react-router";
import { OwnerBillingView, ownerBillingQuery } from "@/components/admin/billing-view";
import { adminState } from "@/lib/admin.functions";
export const Route = createFileRoute("/owner-console-7e29/recent")({
  loader: async ({ context }) => (await adminState()).authenticated ? context.queryClient.ensureQueryData(ownerBillingQuery) : null,
  head: () => ({ meta: [{ title: "পেমেন্ট ও লগ — AUTO PAY Owner" }, { name: "description", content: "AUTO PAY ব্যক্তিগত পেমেন্ট ও লগ" }, { property: "og:title", content: "পেমেন্ট ও লগ — AUTO PAY Owner" }, { property: "og:description", content: "মালিকের পেমেন্ট ও লগ" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Page,
});
function Page() { return Route.useLoaderData() === null ? null : <OwnerBillingView view="recent" />; }
