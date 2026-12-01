import { createFileRoute } from "@tanstack/react-router";
import { OwnerBillingView, ownerBillingQuery } from "@/components/admin/billing-view";
import { adminState } from "@/lib/admin.functions";
export const Route = createFileRoute("/owner-console-7e29/gateway")({
  loader: async ({ context }) => (await adminState()).authenticated ? context.queryClient.ensureQueryData(ownerBillingQuery) : null,
  head: () => ({ meta: [{ title: "নিজস্ব গেটওয়ে — AUTO PAY Owner" }, { name: "description", content: "AUTO PAY ব্যক্তিগত নিজস্ব গেটওয়ে" }, { property: "og:title", content: "নিজস্ব গেটওয়ে — AUTO PAY Owner" }, { property: "og:description", content: "মালিকের নিজস্ব গেটওয়ে" }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex, nofollow" }] }),
  component: Page,
});
function Page() { return Route.useLoaderData() === null ? null : <OwnerBillingView view="gateway" />; }
