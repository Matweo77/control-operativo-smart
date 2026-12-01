"use client";
import { ArrowUpRight, Sparkles } from "lucide-react";

export function SidebarPlanCard({
  collapsed = false,
  planName = "Plan Pro",
  planBadge = "14d prueba",
  usageLabel = "Sucursal Centro · Activo",
  onUpgradeClick,
}) {
  if (collapsed) {
    return (
      <div className="mt-auto flex justify-center px-3 pb-3 pt-4">
        <button
          type="button"
          onClick={onUpgradeClick}
          title={`${planName} (${planBadge}) · Mejorar plan`}
          aria-label="Mejorar plan"
          className="flex size-10 items-center justify-center rounded-md border border-border/80 bg-muted/40 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <Sparkles className="size-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="mt-auto px-3 pb-3 pt-4">
      <div className="rounded-xl border border-border/70 bg-gradient-to-b from-muted/40 to-muted/15 p-3.5 transition-colors hover:border-border">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <span className="truncate">{planName}</span>
          </span>
          <span className="shrink-0 whitespace-nowrap rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-medium text-muted-foreground ring-1 ring-border">
            {planBadge}
          </span>
        </div>

        <p className="mt-1.5 truncate text-[11px] text-muted-foreground">
          {usageLabel}
        </p>

        <button
          type="button"
          onClick={onUpgradeClick}
          className="group mt-3 flex w-full items-center justify-between rounded-md border border-border/80 bg-background px-2.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-accent"
        >
          <span>Mejorar plan</span>
          <ArrowUpRight className="size-3.5 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
        </button>
      </div>
    </div>
  );
}