import { Link, Outlet, useRouter, useRouterState } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  ShieldCheck,
  LayoutDashboard,
  Users,
  Store,
  Receipt,
  Smartphone,
  Landmark,
  KeyRound,
  Settings,
  History,
  LogOut,
  Menu,
  LockKeyhole,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Logo } from "@/components/app/logo";
import { adminLogin, adminLogout } from "@/lib/admin.functions";
import { cn } from "@/lib/utils";

const nav = [
  { to: "/owner-console-7e29", label: "সারসংক্ষেপ", icon: LayoutDashboard },
  { to: "/owner-console-7e29/users", label: "ব্যবহারকারী", icon: Users },
  { to: "/owner-console-7e29/access", label: "প্ল্যান ও ব্যালেন্স", icon: ShieldCheck },
  { to: "/owner-console-7e29/plans", label: "প্ল্যান পরিচালনা", icon: Store },
  { to: "/owner-console-7e29/deposits", label: "ডিপোজিট অনুমোদন", icon: Receipt },
  { to: "/owner-console-7e29/gateway", label: "নিজস্ব গেটওয়ে", icon: Landmark },
  { to: "/owner-console-7e29/recent", label: "পেমেন্ট ও লগ", icon: History },
  { to: "/owner-console-7e29/brands", label: "সব ব্র্যান্ড", icon: Store },
  { to: "/owner-console-7e29/transactions", label: "ট্রানজ্যাকশন", icon: Receipt },
  { to: "/owner-console-7e29/devices", label: "ডিভাইস", icon: Smartphone },
  { to: "/owner-console-7e29/numbers", label: "পেমেন্ট নম্বর", icon: Landmark },
  { to: "/owner-console-7e29/keys", label: "API কী", icon: KeyRound },
  { to: "/owner-console-7e29/settings", label: "সাপোর্ট সেটিংস", icon: Settings },
  { to: "/owner-console-7e29/audit", label: "নিরাপত্তা লগ", icon: History },
] as const;
export function AdminPortal({ authenticated }: { authenticated: boolean }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  useEffect(() => {
    document.documentElement.classList.add("dark");
    return () => document.documentElement.classList.remove("dark");
  }, []);
  if (!authenticated) return <AdminLogin />;
  const current = nav.find((n) => n.to === pathname)?.label ?? "সারসংক্ষেপ";
  const sidebar = (
    <>
      <div className="border-b border-sidebar-border p-5">
        <Logo invert />
        <div className="mt-4 flex items-center gap-2 text-xs font-semibold uppercase text-primary">
          <ShieldCheck className="size-4" />
          Owner Control
        </div>
      </div>
      <nav className="flex-1 space-y-1 overflow-auto p-3">
        {nav.map((n) => (
          <Button
            key={n.to}
            asChild
            variant="ghost"
            className={cn(
              "h-11 w-full justify-start gap-3 text-sm",
              pathname === n.to &&
                "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90",
            )}
          >
            <Link to={n.to} onClick={() => setOpen(false)}>
              <n.icon className="size-4" />
              {n.label}
            </Link>
          </Button>
        ))}
      </nav>
      <div className="border-t border-sidebar-border p-3">
        <Button
          variant="ghost"
          className="w-full justify-start text-muted-foreground"
          onClick={async () => {
            await queryClient.cancelQueries({ queryKey: ["owner-admin"] });
            queryClient.removeQueries({ queryKey: ["owner-admin"] });
            queryClient.removeQueries({ queryKey: ["owner-billing"] });
            await adminLogout();
            await router.navigate({ to: "/owner-console-7e29", replace: true });
            await router.invalidate();
          }}
        >
          <LogOut />
          লগআউট
        </Button>
      </div>
    </>
  );
  return (
    <div className="dark min-h-screen bg-background font-bangla text-foreground">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col border-r border-sidebar-border bg-sidebar lg:flex">
        {sidebar}
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-background/80" onClick={() => setOpen(false)} />
          <aside className="relative flex h-full w-60 flex-col border-r bg-sidebar">
            {sidebar}
          </aside>
        </div>
      )}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b bg-background/95 px-4 md:px-8">
          <div className="flex items-center gap-3">
            <Button
              size="icon"
              variant="ghost"
              className="lg:hidden"
              aria-label="মেনু খুলুন"
              onClick={() => setOpen(true)}
            >
              <Menu />
            </Button>
            <span className="font-semibold">{current}</span>
          </div>
          <span className="flex items-center gap-2 text-xs text-primary">
            <ShieldCheck className="size-4" />
            শুধু মালিকের প্রবেশ
          </span>
        </header>
        <main className="mx-auto max-w-[1500px] p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
function AdminLogin() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [visible, setVisible] = useState(false);
  const router = useRouter();
  return (
    <div className="dark flex min-h-screen flex-col bg-background font-bangla text-foreground">
      <div className="border-b px-6 py-5">
        <Logo invert />
      </div>
      <main className="flex flex-1 items-center justify-center px-5 py-16">
        <div className="w-full max-w-sm">
          <div className="mb-7 flex size-14 items-center justify-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
            <LockKeyhole className="size-7" />
          </div>
          <p className="mb-2 font-sans text-xs font-semibold uppercase text-primary">
            Private owner portal
          </p>
          <h1 className="text-3xl font-semibold">অ্যাডমিন প্রবেশ</h1>
          <form
            className="mt-8 space-y-5"
            onSubmit={async (e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const password = String(new FormData(form).get("password") ?? "");
              setBusy(true);
              setError("");
              try {
                const result = await adminLogin({ data: { password } });
                form.reset();
                if (result.ok) {
                  await router.invalidate();
                } else setError(result.error);
              } catch {
                setError("প্রবেশ করা যায়নি। আবার চেষ্টা করুন।");
              } finally {
                setBusy(false);
              }
            }}
          >
            <div>
              <label htmlFor="owner-password" className="mb-2 block text-sm text-muted-foreground">
                বিশেষ অ্যাডমিন পাসওয়ার্ড
              </label>
              <div className="relative">
                <Input
                  id="owner-password"
                  name="password"
                  type={visible ? "text" : "password"}
                  autoComplete="current-password"
                  required
                  maxLength={256}
                  className="h-12 pr-12"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1.5"
                  aria-label={visible ? "পাসওয়ার্ড লুকান" : "পাসওয়ার্ড দেখুন"}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <Button disabled={busy} className="h-12 w-full">
              {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}প্রবেশ করুন
            </Button>
          </form>
        </div>
      </main>
      <footer className="px-6 py-5 text-center text-xs text-muted-foreground">
        AUTO PAY · Owner Administration
      </footer>
    </div>
  );
}
