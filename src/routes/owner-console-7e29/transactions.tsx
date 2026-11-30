import { createFileRoute } from "@tanstack/react-router";
import { AdminDataView, initialAdminData } from "@/components/admin/data-view";
export const Route = createFileRoute("/owner-console-7e29/transactions")({
  loader: () => initialAdminData("transactions"),
  head: () => ({
    meta: [
      { title: "ট্রানজ্যাকশন — White Dragon Pay Owner" },
      { name: "description", content: "White Dragon Pay ব্যক্তিগত প্রশাসন" },
      { property: "og:title", content: "ট্রানজ্যাকশন — White Dragon Pay Owner" },
      { property: "og:description", content: "মালিকের ব্যক্তিগত প্রশাসন" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Page,
});
function Page() {
  return <AdminDataView view="transactions" initial={Route.useLoaderData()} />;
}
