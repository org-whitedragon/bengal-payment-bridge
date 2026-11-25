import { useQuery } from "@tanstack/react-query";
import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function useMerchant() {
  return useQuery({
    queryKey: ["merchant"],
    queryFn: async () => {
      const { data, error } = await supabase.from("merchants").select("*").maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export const PROVIDER_META: Record<string, { label: string; cls: string }> = {
  bkash: { label: "bKash", cls: "bg-bkash text-primary-foreground" },
  nagad: { label: "Nagad", cls: "bg-nagad text-primary-foreground" },
  rocket: { label: "Rocket", cls: "bg-rocket text-primary-foreground" },
  upay: { label: "Upay", cls: "bg-upay text-primary-foreground" },
};

export function ProviderBadge({ provider }: { provider: string | null | undefined }) {
  if (!provider) return <span className="text-muted-foreground">—</span>;
  const m = PROVIDER_META[provider];
  return <span className={cn("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold", m?.cls)}>{m?.label ?? provider}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    paid: "bg-success text-success-foreground",
    verifying: "bg-warning text-warning-foreground",
    pending: "bg-secondary text-secondary-foreground",
    expired: "bg-muted text-muted-foreground",
    failed: "bg-destructive text-destructive-foreground",
  };
  return <Badge className={cn("border-0 uppercase", map[status])}>{status === "paid" ? "completed" : status}</Badge>;
}

export function CopyButton({ value, label }: { value: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      onClick={() => {
        void navigator.clipboard.writeText(value);
        setDone(true);
        toast.success("Copied");
        setTimeout(() => setDone(false), 1500);
      }}
    >
      {done ? <Check className="size-4" /> : <Copy className="size-4" />}
      {label}
    </Button>
  );
}

export const bdt = (n: number | string) => `৳${Number(n).toLocaleString("en-BD", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;
export const when = (s: string | null) => (s ? new Date(s).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" }) : "—");

export function PageHeader({ title, desc, children }: { title: string; desc?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {desc && <p className="mt-1 text-sm text-muted-foreground">{desc}</p>}
      </div>
      {children}
    </div>
  );
}
