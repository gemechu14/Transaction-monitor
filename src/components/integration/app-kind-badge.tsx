import { Building2, Globe, HelpCircle, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { APP_KIND_LABELS, type AppKind } from "@/config/app-kinds";
import { cn } from "@/lib/utils";

const KIND_STYLE: Record<AppKind | "none", { icon: LucideIcon; tile: string; badge: string }> = {
  internal: { icon: Building2, tile: "bg-primary-soft text-primary", badge: "bg-primary-soft text-primary" },
  external: {
    icon: Globe,
    tile: "bg-status-reversed/10 text-status-reversed",
    badge: "bg-status-reversed/10 text-status-reversed dark:bg-status-reversed/20",
  },
  none: { icon: HelpCircle, tile: "bg-muted text-muted-foreground", badge: "bg-muted text-muted-foreground" },
};

/** "Internal", "External" or "Kind not set", in the kind's colour. */
export function AppKindBadge({ kind }: { kind: AppKind | null }) {
  return (
    <Badge variant="secondary" className={KIND_STYLE[kind ?? "none"].badge}>
      {kind ? APP_KIND_LABELS[kind] : "Kind not set"}
    </Badge>
  );
}

/** A rounded square with the kind's icon: a building for internal apps, a globe for external ones. */
export function AppKindTile({ kind, className }: { kind: AppKind | null; className?: string }) {
  const style = KIND_STYLE[kind ?? "none"];
  const Icon = style.icon;
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center rounded-xl", style.tile, className)}>
      <Icon className="size-5" />
    </span>
  );
}
