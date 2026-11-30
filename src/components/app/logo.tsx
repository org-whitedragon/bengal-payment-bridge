import { cn } from "@/lib/utils";
import logo from "@/assets/auto-pay-logo.png";
import { GATEWAY_NAME } from "@/lib/gateway-integration";

export function Logo({ invert }: { invert?: boolean }) {
  return (
    <div className="flex shrink-0 items-center gap-2.5" aria-label={GATEWAY_NAME}>
      <img src={logo} alt="" width={128} height={128} className="size-9 shrink-0 object-contain" />
      <span className={cn("whitespace-nowrap font-dash text-lg font-bold", invert ? "text-sidebar-foreground" : "text-foreground")}>
        AUTO <span className={invert ? "text-sidebar-primary" : "text-primary"}>PAY</span>
      </span>
    </div>
  );
}
