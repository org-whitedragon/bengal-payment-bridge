import { cn } from "@/lib/utils";
export function Logo({ invert }: { invert?: boolean }) {
  return (
    <div className="flex items-center gap-2">
      <div className={cn("grid size-8 place-items-center rounded-lg font-mono text-sm font-bold", invert ? "bg-sidebar-primary text-sidebar-primary-foreground" : "bg-primary text-primary-foreground")}>WD</div>
      <span className={cn("text-lg font-bold tracking-tight", invert ? "text-sidebar-foreground" : "text-foreground")}>White Dragon <span className={invert ? "text-sidebar-primary" : "text-primary"}>Pay</span></span>
    </div>
  );
}
