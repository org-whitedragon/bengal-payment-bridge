import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";
import {
  Users,
  Store,
  Smartphone,
  CheckCircle2,
  Clock3,
  Wallet,
  TrendingUp,
  BellRing,
  RefreshCw,
  Search,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Eye,
  ShieldBan,
  ShieldCheck,
  Save,
  Loader2,
  Download,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { ProviderBadge, StatusBadge, bdt, when } from "@/components/app/shared";
import { adminList, adminUpdate, adminSaveSupport, adminState } from "@/lib/admin.functions";
import { deviceConnection, type AdminEntity } from "@/lib/admin-policy";
import { toast } from "sonner";

type View =
  | "overview"
  | "users"
  | "brands"
  | "transactions"
  | "devices"
  | "numbers"
  | "keys"
  | "settings"
  | "audit";
type Result = Awaited<ReturnType<typeof adminList>>;
type Row = Record<string, unknown>;
const overviewSchema = z.object({
  users: z.number(),
  brands: z.number(),
  devices: z.number(),
  live_volume: z.number(),
  today_volume: z.number(),
  successful: z.number(),
  pending: z.number(),
  failed_webhooks: z.number(),
  merchant_volumes: z.record(z.string(), z.number()),
  brand_volumes: z.record(z.string(), z.number()),
  daily: z.array(z.object({ day: z.string(), amount: z.number() })),
  providers: z.array(
    z.object({ provider: z.string().nullable(), count: z.number(), amount: z.number() }),
  ),
});
const titles: Record<View, string> = {
  overview: "পুরো গেটওয়ের সারসংক্ষেপ",
  users: "ব্যবহারকারী ও মার্চেন্ট",
  brands: "ব্র্যান্ড তদারকি",
  transactions: "সব ট্রানজ্যাকশন",
  devices: "সংযুক্ত ডিভাইস",
  numbers: "পেমেন্ট নম্বর",
  keys: "API কী নিয়ন্ত্রণ",
  settings: "টেলিগ্রাম সাপোর্ট",
  audit: "অ্যাডমিন কার্যক্রম",
};
export async function initialAdminData(view: View) {
  return (await adminState()).authenticated
    ? adminList({ data: { view, page: 0, search: "", status: "", mode: "live" } })
    : null;
}
const s = (r: Row, k: string) => String(r[k] ?? "");
const columns: Record<Exclude<View, "overview" | "settings">, [string, string][]> = {
  users: [
    ["business_name", "ব্যবসা"],
    ["email", "ইমেইল"],
    ["brands_count", "ব্র্যান্ড"],
    ["volume", "সফল ডিপোজিট"],
    ["suspended", "অবস্থা"],
    ["created_at", "যোগদান"],
  ],
  brands: [
    ["name", "ব্র্যান্ড"],
    ["merchant_name", "মার্চেন্ট"],
    ["domain", "ডোমেন"],
    ["volume", "সফল ডিপোজিট"],
    ["suspended", "অবস্থা"],
  ],
  transactions: [
    ["invoice_id", "ইনভয়েস"],
    ["merchant_name", "মার্চেন্ট"],
    ["brand_name", "ব্র্যান্ড"],
    ["amount", "টাকা"],
    ["provider", "মাধ্যম"],
    ["trx_id", "TrxID"],
    ["status", "অবস্থা"],
    ["created_at", "সময়"],
  ],
  devices: [
    ["name", "ডিভাইস"],
    ["merchant_name", "মার্চেন্ট"],
    ["connection", "সংযোগ"],
    ["last_seen_at", "শেষ যোগাযোগ"],
  ],
  numbers: [
    ["number", "নম্বর"],
    ["merchant_name", "মার্চেন্ট"],
    ["provider", "মাধ্যম"],
    ["daily_limit", "দৈনিক সীমা"],
    ["used_today", "আজ ব্যবহৃত"],
    ["active", "অবস্থা"],
  ],
  keys: [
    ["label", "নাম"],
    ["merchant_name", "মার্চেন্ট"],
    ["key_prefix", "কী প্রিফিক্স"],
    ["mode", "মোড"],
    ["revoked", "অবস্থা"],
    ["last_used_at", "শেষ ব্যবহার"],
  ],
  audit: [
    ["action", "কাজ"],
    ["entity_type", "বিভাগ"],
    ["entity_id", "রেকর্ড"],
    ["created_at", "সময়"],
  ],
};
const editFields: Record<string, [string, string, string][]> = {
  users: [
    ["business_name", "ব্যবসার নাম", "text"],
    ["custom_domain", "ডোমেন", "text"],
    ["match_window_minutes", "ম্যাচিং সময় (মিনিট)", "number"],
  ],
  brands: [
    ["name", "ব্র্যান্ডের নাম", "text"],
    ["domain", "ডোমেন", "text"],
    ["support_email", "সাপোর্ট ইমেইল", "email"],
    ["mobile_number", "মোবাইল", "text"],
  ],
  devices: [
    ["name", "ডিভাইসের নাম", "text"],
    ["active", "সক্রিয়", "switch"],
  ],
  numbers: [
    ["number", "পেমেন্ট নম্বর", "text"],
    ["daily_limit", "দৈনিক সীমা", "number"],
    ["priority", "অগ্রাধিকার", "number"],
    ["active", "সক্রিয়", "switch"],
  ],
};
export function AdminDataView({ view, initial }: { view: View; initial: Result | null }) {
  const [page, setPage] = useState(0),
    [search, setSearch] = useState(""),
    [status, setStatus] = useState(""),
    [mode, setMode] = useState<"live" | "test" | "all">("live");
  const [details, setDetails] = useState<Row | null>(null),
    [editing, setEditing] = useState<Row | null>(null),
    [confirm, setConfirm] = useState<{
      row: Row;
      entity: AdminEntity;
      patch: Record<string, unknown>;
      label: string;
    } | null>(null),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  const qc = useQueryClient();
  const query = useQuery({
    queryKey: ["owner-admin", view, page, search, status, mode],
    queryFn: () => adminList({ data: { view, page, search, status, mode } }),
    enabled: initial !== null,
    initialData:
      page === 0 && !search && !status && mode === "live" ? (initial ?? undefined) : undefined,
    refetchInterval: 30000,
    retry: false,
  });
  if (initial === null) return null;
  const result = query.data;
  const parsed = overviewSchema.safeParse(result?.overview);
  const stats = parsed.success ? parsed.data : null;
  const refresh = async () => {
    await qc.invalidateQueries({ queryKey: ["owner-admin"] });
  };
  async function update(entity: AdminEntity, row: Row, patch: Record<string, unknown>) {
    setBusy(true);
    try {
      await adminUpdate({ data: { entity, id: s(row, "id"), patch } });
      toast.success("পরিবর্তন সংরক্ষিত");
      setEditing(null);
      setConfirm(null);
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি");
    } finally {
      setBusy(false);
    }
  }
  const rows: Row[] = (result?.rows ?? []).map((r) => ({
    ...r,
    volume:
      view === "users"
        ? (stats?.merchant_volumes[s(r, "id")] ?? 0)
        : (stats?.brand_volumes[s(r, "id")] ?? 0),
  }));
  function cell(r: Row, key: string) {
    if (key === "amount" || key === "daily_limit" || key === "used_today" || key === "volume")
      return bdt(Number(r[key] ?? 0));
    if (
      key === "created_at" ||
      key === "paid_at" ||
      key === "last_seen_at" ||
      key === "last_used_at"
    )
      return when(r[key] ? s(r, key) : null);
    if (key === "provider") return <ProviderBadge provider={s(r, key)} />;
    if (key === "status") return <StatusBadge status={s(r, key)} />;
    if (key === "connection")
      return (
        <span
          className={
            r["active"] &&
            deviceConnection(true, r["last_seen_at"] ? s(r, "last_seen_at") : null) ===
              "সাম্প্রতিক সংযোগ"
              ? "text-primary"
              : "text-muted-foreground"
          }
        >
          {deviceConnection(Boolean(r["active"]), r["last_seen_at"] ? s(r, "last_seen_at") : null)}
        </span>
      );
    if (key === "suspended")
      return (
        <span className={r[key] ? "text-destructive" : "text-primary"}>
          {r[key] ? "বন্ধ" : r["active"] === false ? "নিষ্ক্রিয়" : "সক্রিয়"}
        </span>
      );
    if (key === "revoked")
      return (
        <span className={r[key] ? "text-destructive" : "text-primary"}>
          {r[key] ? "বাতিল" : "সক্রিয়"}
        </span>
      );
    if (key === "active")
      return (
        <span className={r[key] ? "text-primary" : "text-muted-foreground"}>
          {r[key] ? "সক্রিয়" : "বন্ধ"}
        </span>
      );
    return s(r, key) || "—";
  }
  const exportRows = () => {
    const cols = view === "overview" || view === "settings" ? [] : columns[view];
    const escape = (v: string) => `"${(/^[=+@\-]/.test(v) ? "'" : "") + v.replaceAll('"', '""')}"`;
    const csv =
      "\uFEFF" +
      [
        cols.map((c) => escape(c[1])).join(","),
        ...rows.map((r) => cols.map((c) => escape(s(r, c[0]))).join(",")),
      ].join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `white-dragon-${view}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <>
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold uppercase text-primary">
            White Dragon Pay / Administration
          </p>
          <h1 className="text-2xl font-semibold">{titles[view]}</h1>
        </div>
        <div className="flex gap-2">
          {view !== "overview" && view !== "settings" && (
            <Button
              variant="outline"
              size="icon"
              title="এই পৃষ্ঠার CSV ডাউনলোড"
              aria-label="CSV ডাউনলোড"
              onClick={exportRows}
            >
              <Download />
            </Button>
          )}
          <Button
            variant="outline"
            size="icon"
            title="রিফ্রেশ"
            aria-label="রিফ্রেশ"
            onClick={() => void query.refetch()}
          >
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          </Button>
        </div>
      </div>
      {query.error ? (
        <div role="alert" className="border-l-2 border-destructive p-4">
          <p>তথ্য পাওয়া যাচ্ছে না অথবা সেশন শেষ হয়েছে।</p>
          <Button className="mt-3" variant="outline" onClick={() => void router.invalidate()}>
            আবার প্রবেশ করুন
          </Button>
        </div>
      ) : !result ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin" />
        </div>
      ) : view === "overview" && stats ? (
        <>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {[
              {
                label: "মোট ব্যবহারকারী",
                value: String(stats.users),
                icon: Users,
                tone: "text-chart-1",
              },
              {
                label: "আজ সফল ডিপোজিট",
                value: bdt(stats.today_volume),
                icon: TrendingUp,
                tone: "text-primary",
              },
              {
                label: "মোট সফল ডিপোজিট",
                value: bdt(stats.live_volume),
                icon: Wallet,
                tone: "text-chart-3",
              },
              {
                label: "সফল ট্রানজ্যাকশন",
                value: String(stats.successful),
                icon: CheckCircle2,
                tone: "text-primary",
              },
              {
                label: "অপেক্ষমাণ পেমেন্ট",
                value: String(stats.pending),
                icon: Clock3,
                tone: "text-warning",
              },
              {
                label: "সক্রিয় ব্র্যান্ড",
                value: String(stats.brands),
                icon: Store,
                tone: "text-chart-5",
              },
              {
                label: "সাম্প্রতিক ডিভাইস সংযোগ",
                value: String(stats.devices),
                icon: Smartphone,
                tone: "text-chart-1",
              },
              {
                label: "ব্যর্থ ওয়েবহুক",
                value: String(stats.failed_webhooks),
                icon: BellRing,
                tone: "text-destructive",
              },
            ].map((m) => (
              <div key={m.label} className="relative min-h-32 rounded-lg border bg-card p-4 md:p-5">
                <m.icon className={`mb-4 size-5 ${m.tone}`} />
                <div className="break-words font-sans text-2xl font-semibold">{m.value}</div>
                <div className="mt-1 text-sm text-muted-foreground">{m.label}</div>
              </div>
            ))}
          </div>
          <section className="mt-8 border-t pt-6">
            <div className="mb-6 flex justify-between">
              <h2 className="text-lg font-semibold">সফল লাইভ ডিপোজিট</h2>
              <span className="text-sm text-muted-foreground">শেষ ১৪ দিন · বাংলাদেশ সময়</span>
            </div>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={stats.daily} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid stroke="var(--border)" vertical={false} />
                  <XAxis
                    dataKey="day"
                    tickFormatter={(d) => String(d).slice(5)}
                    stroke="var(--muted-foreground)"
                    fontSize={12}
                    tickLine={false}
                  />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      background: "var(--popover)",
                      borderColor: "var(--border)",
                      color: "var(--foreground)",
                    }}
                    formatter={(v) => bdt(Number(v))}
                  />
                  <Area
                    dataKey="amount"
                    name="ডিপোজিট"
                    type="monotone"
                    stroke="var(--primary)"
                    fill="var(--primary)"
                    fillOpacity={0.12}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </section>
          <section className="mt-8 grid gap-8 border-t pt-6 md:grid-cols-2">
            <div>
              <h2 className="mb-4 text-lg font-semibold">মাধ্যম অনুযায়ী ডিপোজিট</h2>
              {stats.providers.length ? (
                stats.providers.map((p) => (
                  <div
                    key={p.provider ?? "unknown"}
                    className="flex items-center justify-between border-b py-3"
                  >
                    <ProviderBadge provider={p.provider} />
                    <span className="font-sans">
                      {bdt(p.amount)}{" "}
                      <span className="ml-3 text-xs text-muted-foreground">{p.count} trx</span>
                    </span>
                  </div>
                ))
              ) : (
                <Empty />
              )}
            </div>
            <div>
              <h2 className="mb-4 text-lg font-semibold">মার্চেন্ট অনুযায়ী ডিপোজিট</h2>
              {result.merchants.map((m) => (
                <div key={m.id} className="flex justify-between gap-4 border-b py-3">
                  <span className="truncate">{m.business_name}</span>
                  <span className="font-sans">{bdt(stats.merchant_volumes[m.id] ?? 0)}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      ) : view === "settings" ? (
        <SupportForm current={result.support?.telegram_url ?? ""} onSaved={refresh} />
      ) : view !== "overview" ? (
        <>
          <div className="mb-4 flex flex-wrap gap-3">
            <div className="relative min-w-0 max-w-md flex-1">
              <Search className="absolute left-3 top-3 size-4 text-muted-foreground" />
              <Input
                aria-label="খুঁজুন"
                placeholder={
                  view === "transactions" ? "TrxID, ইনভয়েস বা নাম খুঁজুন" : "নাম বা ইমেইল খুঁজুন"
                }
                className="h-10 pl-10"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(0);
                }}
              />
            </div>
            {view === "transactions" && (
              <>
                <Select
                  value={mode}
                  onValueChange={(v) => {
                    if (v === "live" || v === "test" || v === "all") {
                      setMode(v);
                      setPage(0);
                    }
                  }}
                >
                  <SelectTrigger className="w-32">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="live">Live</SelectItem>
                    <SelectItem value="test">Test</SelectItem>
                    <SelectItem value="all">সব মোড</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={status || "all"}
                  onValueChange={(v) => {
                    setStatus(v === "all" ? "" : v);
                    setPage(0);
                  }}
                >
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {["all", "paid", "pending", "verifying", "expired", "failed"].map((v) => (
                      <SelectItem key={v} value={v}>
                        {v === "all" ? "সব স্ট্যাটাস" : v}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </>
            )}
          </div>
          <div className="overflow-x-auto rounded-lg border">
            <table className="w-full text-left text-sm">
              <thead className="bg-secondary/50 text-muted-foreground">
                <tr>
                  {columns[view].map(([key, label]) => (
                    <th key={key} className="whitespace-nowrap px-4 py-3 font-medium">
                      {label}
                    </th>
                  ))}
                  <th className="px-4 py-3">নিয়ন্ত্রণ</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={s(r, "id")} className="border-t hover:bg-secondary/20">
                    {columns[view].map(([key]) => (
                      <td key={key} className="max-w-60 truncate whitespace-nowrap px-4 py-4">
                        {cell(r, key)}
                      </td>
                    ))}
                    <td className="px-4 py-3">
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label="বিস্তারিত দেখুন"
                          title="বিস্তারিত"
                          onClick={() => setDetails(r)}
                        >
                          <Eye />
                        </Button>
                        {editFields[view] && !(view === "users" && !r["has_merchant"]) && (
                          <Button
                            size="icon"
                            variant="ghost"
                            aria-label="সম্পাদনা"
                            title="সম্পাদনা"
                            onClick={() => setEditing(r)}
                          >
                            <Pencil />
                          </Button>
                        )}
                        {((view === "users" && r["has_merchant"] && !r["owner"]) ||
                          view === "brands") && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className={r["suspended"] ? "text-primary" : "text-destructive"}
                            aria-label={r["suspended"] ? "চালু করুন" : "বন্ধ করুন"}
                            title={r["suspended"] ? "চালু করুন" : "বন্ধ করুন"}
                            onClick={() =>
                              setConfirm({
                                row: r,
                                entity: view === "users" ? "merchant_controls" : "brand_controls",
                                patch: { suspended: !r["suspended"] },
                                label: r["suspended"] ? "চালু করুন" : "বন্ধ করুন",
                              })
                            }
                          >
                            {r["suspended"] ? <ShieldCheck /> : <ShieldBan />}
                          </Button>
                        )}
                        {view === "keys" && !r["revoked"] && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive"
                            aria-label="কী বাতিল করুন"
                            title="কী বাতিল করুন"
                            onClick={() =>
                              setConfirm({
                                row: r,
                                entity: "api_keys",
                                patch: { revoked: true },
                                label: "কী বাতিল করুন",
                              })
                            }
                          >
                            <ShieldBan />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && <Empty />}
          </div>
          <div className="mt-4 flex items-center justify-between text-sm text-muted-foreground">
            <span>
              {result.count} রেকর্ড · পৃষ্ঠা {page + 1}
            </span>
            <div className="flex gap-2">
              <Button
                size="icon"
                variant="outline"
                aria-label="আগের পৃষ্ঠা"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
              >
                <ChevronLeft />
              </Button>
              <Button
                size="icon"
                variant="outline"
                aria-label="পরের পৃষ্ঠা"
                disabled={(page + 1) * 50 >= result.count}
                onClick={() => setPage(page + 1)}
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        </>
      ) : null}
      <Dialog
        open={details !== null}
        onOpenChange={(o) => {
          if (!o) setDetails(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto font-bangla">
          <DialogHeader>
            <DialogTitle>বিস্তারিত তথ্য</DialogTitle>
          </DialogHeader>
          <dl className="space-y-3">
            {details &&
              Object.entries(details)
                .filter(([k]) => k !== "owner")
                .map(([k, v]) => (
                  <div key={k} className="border-b pb-2">
                    <dt className="mb-1 text-xs text-muted-foreground">{k}</dt>
                    <dd className="break-all text-sm">
                      {typeof v === "object" ? JSON.stringify(v, null, 2) : String(v ?? "—")}
                    </dd>
                  </div>
                ))}
          </dl>
        </DialogContent>
      </Dialog>
      <Dialog
        open={editing !== null}
        onOpenChange={(o) => {
          if (!o) setEditing(null);
        }}
      >
        <DialogContent className="font-bangla">
          <DialogHeader>
            <DialogTitle>তথ্য সম্পাদনা</DialogTitle>
          </DialogHeader>
          {editing && (
            <EditForm
              key={s(editing, "id")}
              row={editing}
              fields={editFields[view] ?? []}
              busy={busy}
              onSave={(patch) =>
                void update(
                  view === "users"
                    ? "merchants"
                    : view === "numbers"
                      ? "payment_numbers"
                      : view === "devices"
                        ? "devices"
                        : "brands",
                  editing,
                  patch,
                )
              }
            />
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={confirm !== null}
        onOpenChange={(o) => {
          if (!o) setConfirm(null);
        }}
      >
        <DialogContent className="font-bangla">
          <DialogHeader>
            <DialogTitle>{confirm?.label}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">
            এই পরিবর্তন সঙ্গে সঙ্গে কার্যকর হবে এবং নিরাপত্তা লগে সংরক্ষিত থাকবে।
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setConfirm(null)}>
              ফিরে যান
            </Button>
            <Button
              disabled={busy}
              onClick={() => {
                if (confirm) void update(confirm.entity, confirm.row, confirm.patch);
              }}
            >
              {busy ? <Loader2 className="animate-spin" /> : <ShieldCheck />}নিশ্চিত করুন
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
function Empty() {
  return (
    <div className="py-14 text-center text-sm text-muted-foreground">এখনও কোনো রেকর্ড নেই</div>
  );
}
function EditForm({
  row,
  fields,
  busy,
  onSave,
}: {
  row: Row;
  fields: [string, string, string][];
  busy: boolean;
  onSave: (patch: Record<string, unknown>) => void;
}) {
  const [values, setValues] = useState<Record<string, unknown>>(
    Object.fromEntries(fields.map(([k]) => [k, row[k] ?? ""])),
  );
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        onSave(values);
      }}
    >
      {fields.map(([k, label, type]) => (
        <div key={k}>
          <label className="mb-2 block text-sm" htmlFor={k}>
            {label}
          </label>
          {type === "switch" ? (
            <Switch
              id={k}
              checked={Boolean(values[k])}
              onCheckedChange={(v) => setValues({ ...values, [k]: v })}
            />
          ) : (
            <Input
              id={k}
              type={type}
              value={String(values[k] ?? "")}
              required={[
                "name",
                "number",
                "business_name",
                "daily_limit",
                "match_window_minutes",
              ].includes(k)}
              onChange={(e) =>
                setValues({
                  ...values,
                  [k]: type === "number" ? Number(e.target.value) : e.target.value,
                })
              }
            />
          )}
        </div>
      ))}
      <Button disabled={busy} type="submit" className="w-full">
        {busy ? <Loader2 className="animate-spin" /> : <Save />}সংরক্ষণ করুন
      </Button>
    </form>
  );
}
function SupportForm({ current, onSaved }: { current: string; onSaved: () => Promise<void> }) {
  const [value, setValue] = useState(current),
    [busy, setBusy] = useState(false);
  return (
    <form
      className="max-w-xl space-y-5 border-t pt-6"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        try {
          await adminSaveSupport({ data: { telegram: value } });
          toast.success("টেলিগ্রাম সাপোর্ট সংরক্ষিত");
          await onSaved();
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "সংরক্ষণ করা যায়নি");
        } finally {
          setBusy(false);
        }
      }}
    >
      <div>
        <label htmlFor="telegram" className="mb-2 block text-sm">
          Telegram লিংক বা ইউজারনেম
        </label>
        <Input
          id="telegram"
          placeholder="https://t.me/your_support অথবা @your_support"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          maxLength={200}
        />
      </div>
      <Button disabled={busy}>
        {busy ? <Loader2 className="animate-spin" /> : <Save />}সংরক্ষণ করুন
      </Button>
      {current && (
        <a
          className="block text-sm text-primary underline"
          href={current}
          target="_blank"
          rel="noopener noreferrer"
        >
          Telegram সাপোর্ট খুলুন
        </a>
      )}
    </form>
  );
}
