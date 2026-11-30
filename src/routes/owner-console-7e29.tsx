import { createFileRoute } from "@tanstack/react-router";
import { AdminPortal } from "@/components/admin/portal";
import { adminState } from "@/lib/admin.functions";
export const Route = createFileRoute("/owner-console-7e29")({
  loader: () => adminState(),
  head: () => ({
    meta: [
      { title: "ব্যক্তিগত প্রশাসন — AUTO PAY" },
      { name: "description", content: "AUTO PAY মালিকের ব্যক্তিগত প্রবেশ" },
      { property: "og:title", content: "ব্যক্তিগত প্রশাসন — AUTO PAY" },
      { property: "og:description", content: "মালিকের ব্যক্তিগত প্রবেশ" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: Portal,
});
function Portal() {
  return <AdminPortal authenticated={Route.useLoaderData().authenticated} />;
}
