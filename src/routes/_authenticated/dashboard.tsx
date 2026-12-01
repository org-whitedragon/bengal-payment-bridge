import { createFileRoute, Link, Outlet, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  BookOpen, ChevronDown, FlaskConical, KeyRound, LayoutDashboard, Link2, LogOut, Menu, Moon, Palette, Receipt,
  Smartphone, Store, Sun, Wallet, Settings, Download, Landmark, Bell,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Logo } from "@/components/app/logo";
import { SupportLink } from "@/components/app/support-link";
import { useMerchant } from "@/components/app/shared";
import { cn } from "@/lib/utils";
import { BillingNotice } from "@/components/app/billing-view";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { title: "Dashboard — AUTO PAY" }, { name: "description", content: "Merchant dashboard" }, { property: "og:title", content: "Dashboard — AUTO PAY" }, { property: "og:description", content: "Merchant dashboard" }] }),
  component: Layout,
});

type Item = { to: string; label: string; icon: typeof LayoutDashboard; exact?: boolean };
const main: Item[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { to: "/dashboard/add-funds", label: "ডিপোজিট", icon: Wallet },
  { to: "/dashboard/plans", label: "প্ল্যান", icon: Store },
  { to: "/dashboard/my-plan", label: "আমার প্ল্যান", icon: Receipt },
  { to: "/dashboard/links", label: "Payment Link", icon: Link2 },
  { to: "/dashboard/transactions", label: "Transactions", icon: Receipt },
  { to: "/dashboard/ledger", label: "Balance Ledger", icon: Wallet },
  { to: "/dashboard/brands", label: "Brands", icon: Store },
  { to: "/dashboard/devices", label: "Devices", icon: Smartphone },
];
const settings: Item[] = [
  { to: "/dashboard/numbers", label: "Mobile Banking", icon: Landmark },
  { to: "/dashboard/branding", label: "Checkout Branding", icon: Palette },
  { to: "/dashboard/developers", label: "API & Webhooks", icon: KeyRound },
];
const others: Item[] = [
  { to: "/dashboard/android-app", label: "Android App", icon: Download },
  { to: "/dashboard/simulator", label: "Sandbox Simulator", icon: FlaskConical },
  { to: "/dashboard/docs", label: "Developer Docs", icon: BookOpen },
];

function NavLink({ n, onClick }: { n: Item; onClick?: () => void }) {
  return (
    <Link
      to={n.to}
      onClick={onClick}
      activeOptions={{ exact: !!n.exact }}
      className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-sidebar-foreground/85 transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      activeProps={{ className: "!bg-sidebar-primary !text-sidebar-primary-foreground shadow-md" }}
    >
      <n.icon className="size-[18px] shrink-0" />
      {n.label}
    </Link>
  );
}

function Layout() {
  const { data: m } = useMerchant();
  const navigate = useNavigate();
  const path = useRouterState({ select: (s) => s.location.pathname });
  const [dark, setDark] = useState(true);
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(true);
  useEffect(() => { setDark(localStorage.getItem("dash-theme") !== "light"); }, []);
  // Dialogs and menus render outside this layout, so the theme class goes on <html> while the dashboard is open.
  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    return () => document.documentElement.classList.remove("dark");
  }, [dark]);
  const toggleTheme = () => setDark((d) => { localStorage.setItem("dash-theme", d ? "light" : "dark"); return !d; });
  const settingsActive = settings.some((s) => path.startsWith(s.to));
  const close = () => setOpen(false);

  const sidebar = (
    <>
      <div className="flex h-16 items-center border-b border-sidebar-border px-5"><Logo invert /></div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        <p className="px-3 pb-1 pt-2 text-sm font-medium text-sidebar-foreground/55">Dashboard</p>
        {main.map((n) => <NavLink key={n.to} n={n} onClick={close} />)}
        <button
          onClick={() => setSettingsOpen((o) => !o)}
          className={cn("flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-[15px] font-medium text-sidebar-foreground/85 hover:bg-sidebar-accent", settingsActive && "text-sidebar-primary")}
        >
          <Settings className="size-[18px]" /> Payment Settings
          <ChevronDown className={cn("ml-auto size-4 transition-transform", settingsOpen && "rotate-180")} />
        </button>
        {settingsOpen && <div className="ml-4 space-y-1">{settings.map((n) => <NavLink key={n.to} n={n} onClick={close} />)}</div>}
        <p className="px-3 pb-1 pt-4 text-sm font-medium text-sidebar-foreground/55">Others</p>
        {others.map((n) => <NavLink key={n.to} n={n} onClick={close} />)}
        <SupportLink />
      </nav>
      <button
        onClick={async () => { await supabase.auth.signOut(); void navigate({ to: "/auth" }); }}
        className="m-3 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent"
      >
        <LogOut className="size-4" /> Sign out
      </button>
    </>
  );

  return (
    <div className={cn("flex min-h-screen bg-background font-dash text-foreground", dark && "dark")}>
      <aside className="sticky top-0 hidden h-screen w-72 shrink-0 flex-col border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-foreground/40" onClick={close} />
          <aside className="relative flex h-full w-72 flex-col bg-sidebar text-sidebar-foreground">{sidebar}</aside>
        </div>
      )}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-sidebar px-4 text-sidebar-foreground md:px-6">
          <button aria-label="Open menu" className="rounded-md p-2 hover:bg-sidebar-accent lg:hidden" onClick={() => setOpen(true)}><Menu className="size-6" /></button>
          <Menu className="hidden size-6 text-sidebar-foreground/70 lg:block" />
          <div className="ml-auto flex items-center gap-3">
            <button aria-label="Toggle theme" onClick={toggleTheme} className="grid size-10 place-items-center rounded-full bg-sidebar-accent">{dark ? <Moon className="size-5" /> : <Sun className="size-5" />}</button>
            <span className="grid size-10 place-items-center rounded-full bg-sidebar-accent"><Bell className="size-5 text-warning" /></span>
            <div className="flex items-center gap-2">
              <span className="grid size-10 place-items-center rounded-full bg-sidebar-primary font-bold text-sidebar-primary-foreground">{(m?.business_name ?? "?").slice(0, 1).toUpperCase()}</span>
              <span className="hidden max-w-40 truncate text-sm font-medium sm:block">{m?.business_name}</span>
            </div>
          </div>
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 md:p-6"><BillingNotice /><Outlet /></main>
      </div>
    </div>
  );
}
