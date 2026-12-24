import { Badge } from "@/components/ui/badge";
import { API_SECURITY_LABELS, API_SECURITY_STYLES, API_STAGE_STYLES } from "@/config/api-stages";
import { cn } from "@/lib/utils";
import type { ApiSecurityStage, ApiStage } from "@/types/integration";

export function ApiStageBadge({ stage, className }: { stage: ApiStage; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("gap-1.5", API_STAGE_STYLES[stage], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {stage}
    </Badge>
  );
}

export function ApiSecurityBadge({ stage, className }: { stage: ApiSecurityStage; className?: string }) {
  return (
    <Badge variant="secondary" className={cn("gap-1.5", API_SECURITY_STYLES[stage], className)}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {API_SECURITY_LABELS[stage]}
    </Badge>
  );
}
