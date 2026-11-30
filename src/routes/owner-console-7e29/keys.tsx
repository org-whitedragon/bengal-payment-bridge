import { createFileRoute } from "@tanstack/react-router";
import { AdminDataView, initialAdminData } from "@/components/admin/data-view";
export const Route = createFileRoute("/owner-console-7e29/keys")({
  loader: () => initialAdminData("keys"),
  head: () => ({
    meta: [
      { title: "API কী — AUTO PAY Owner" },
      { name: "description", content: "AUTO PAY ব্যক্তিগত প্রশাসন" },
      { property: "og:title", content: "API কী — AUTO PAY Owner" },
      { property: "og:description", content: "মালিকের ব্যক্তিগত প্রশাসন" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Page,
});
function Page() {
  return <AdminDataView view="keys" initial={Route.useLoaderData()} />;
}
