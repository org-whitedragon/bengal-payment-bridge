import { createFileRoute } from "@tanstack/react-router";
import { AdminDataView, initialAdminData } from "@/components/admin/data-view";
export const Route = createFileRoute("/owner-console-7e29/numbers")({
  loader: () => initialAdminData("numbers"),
  head: () => ({
    meta: [
      { title: "পেমেন্ট নম্বর — White Dragon Pay Owner" },
      { name: "description", content: "White Dragon Pay ব্যক্তিগত প্রশাসন" },
      { property: "og:title", content: "পেমেন্ট নম্বর — White Dragon Pay Owner" },
      { property: "og:description", content: "মালিকের ব্যক্তিগত প্রশাসন" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Page,
});
function Page() {
  return <AdminDataView view="numbers" initial={Route.useLoaderData()} />;
}
