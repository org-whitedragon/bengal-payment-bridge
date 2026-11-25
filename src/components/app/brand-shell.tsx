import type { ReactNode } from "react";
import { ShieldCheck } from "lucide-react";

export type Brand = { business_name: string; logo_url: string | null; primary_color: string; accent_color: string } | null | undefined;

/** Merchant-branded frame. Colours come from merchant data, so they are applied as CSS variables. */
export function BrandShell({ brand, children, testMode }: { brand: Brand; children: ReactNode; testMode?: boolean }) {
  const style = { "--brand": brand?.primary_color ?? "var(--primary)", "--brand-accent": brand?.accent_color ?? "var(--sidebar)" } as React.CSSProperties;
  return (
    <div style={style} className="min-h-screen bg-muted px-4 py-8">
      <div className="mx-auto max-w-md overflow-hidden rounded-2xl border bg-card shadow-xl">
        {testMode && <div className="bg-warning py-1 text-center text-xs font-semibold text-warning-foreground">SANDBOX — no real money</div>}
        <div className="flex items-center gap-3 bg-[var(--brand-accent)] p-5 text-primary-foreground">
          {brand?.logo_url ? <img src={brand.logo_url} alt="" className="size-11 rounded-lg bg-card object-contain p-1" /> : <div className="grid size-11 place-items-center rounded-lg bg-[var(--brand)] text-lg font-bold">{brand?.business_name?.slice(0, 1) ?? "?"}</div>}
          <div><p className="font-semibold">{brand?.business_name}</p><p className="text-xs opacity-70">Secure checkout</p></div>
        </div>
        <div className="p-5">{children}</div>
        <div className="flex items-center justify-center gap-1.5 border-t py-3 text-xs text-muted-foreground"><ShieldCheck className="size-3.5" /> Payments verified automatically</div>
      </div>
    </div>
  );
}
