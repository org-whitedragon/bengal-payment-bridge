import { createFileRoute, Link, Outlet, useNavigate } from "@tanstack/react-router";
import { BookOpen, FlaskConical, KeyRound, LayoutDashboard, Link2, LogOut, Palette, Phone, Receipt, Wallet } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/app/logo";
import { useMerchant } from "@/components/app/shared";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — White Dragon Pay" }, { name: "description", content: "Merchant dashboard" }, { property: "og:title", content: "Dashboard — White Dragon Pay" }, { property: "og:description", content: "Merchant dashboard" }] }),
  component: Layout,
});

const nav = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/transactions", label: "Transactions", icon: Receipt },
  { to: "/dashboard/ledger", label: "Balance ledger", icon: Wallet },
  { to: "/dashboard/numbers", label: "Number pool", icon: Phone },
  { to: "/dashboard/links", label: "Payment links", icon: Link2 },
  { to: "/dashboard/branding", label: "Branding", icon: Palette },
  { to: "/dashboard/developers", label: "API & webhooks", icon: KeyRound },
  { to: "/dashboard/simulator", label: "Sandbox simulator", icon: FlaskConical },
  { to: "/dashboard/docs", label: "API docs", icon: BookOpen },
] as const;

function Layout() {
  const { data: m } = useMerchant();
  const navigate = useNavigate();
  return (
    <div className="flex min-h-screen">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-sidebar p-4 text-sidebar-foreground md:flex">
        <div className="px-2 py-2"><Logo invert /></div>
        <div className="mx-2 mt-4 rounded-lg bg-sidebar-accent px-3 py-2">
          <p className="text-xs text-sidebar-foreground/60">Merchant</p>
          <p className="truncate font-semibold">{m?.business_name ?? "…"}</p>
        </div>
        <nav className="mt-4 flex flex-1 flex-col gap-0.5">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              activeOptions={{ exact: "exact" in n }}
              className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/75 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              activeProps={{ className: "bg-sidebar-accent text-sidebar-primary font-medium" }}
            >
              <n.icon className="size-4" />
              {n.label}
            </Link>
          ))}
        </nav>
        <button
          onClick={async () => { await supabase.auth.signOut(); void navigate({ to: "/auth" }); }}
          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent"
        >
          <LogOut className="size-4" /> Sign out
        </button>
      </aside>
      <div className="min-w-0 flex-1">
        <div className="flex gap-2 overflow-x-auto border-b bg-sidebar p-2 md:hidden">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} activeOptions={{ exact: "exact" in n }} className="whitespace-nowrap rounded-md px-3 py-1.5 text-xs text-sidebar-foreground/75" activeProps={{ className: "bg-sidebar-accent text-sidebar-primary" }}>{n.label}</Link>
          ))}
        </div>
        <main className="mx-auto max-w-6xl p-6 md:p-10"><Outlet /></main>
      </div>
    </div>
  );
}
