import { Link } from "@tanstack/react-router";
import { Code2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CopyButton } from "./shared";
import { GATEWAY_NAME, PAYMENT_ENDPOINT, lovableIntegrationPrompt } from "@/lib/gateway-integration";

export function GatewayDetails({ brandName, compact = false }: { brandName?: string; compact?: boolean }) {
  const fields = [
    ["Gateway name", GATEWAY_NAME],
    ["API Endpoint · POST", PAYMENT_ENDPOINT],
  ];
  return <section aria-label="গেটওয়ে সংযোগ" className={compact ? "space-y-3" : "mb-6 space-y-4 border-y py-5"}>
    {!compact && <h2 className="text-lg font-semibold">গেটওয়ে সংযোগ</h2>}
    <div className={compact ? "space-y-3" : "grid gap-4 lg:grid-cols-2"}>
      {fields.map(([label, value]) => <div key={label} className="min-w-0 space-y-1.5">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <div className="flex items-center gap-2"><code className="min-w-0 flex-1 break-all rounded-md border bg-background p-2 text-xs">{value}</code><CopyButton value={value ?? ""} label="কপি" /></div>
      </div>)}
    </div>
    <div className="flex flex-wrap gap-2"><CopyButton value={lovableIntegrationPrompt(brandName)} label="Lovable প্রম্পট কপি" />
      <Button asChild variant="ghost" size="sm"><Link to="/dashboard/docs"><Code2 className="size-4" />সংযোগ গাইড</Link></Button>
    </div>
  </section>;
}