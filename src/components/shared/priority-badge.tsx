import { Badge } from "@/components/ui/badge";
import { PRIORITY_LABELS, PRIORITY_STYLES } from "@/config/priority";
import { cn } from "@/lib/utils";
import type { TaskPriority } from "@/types/priority";

export function PriorityBadge({ priority }: { priority: TaskPriority }) {
  return (
    <Badge variant="secondary" className={cn("gap-1.5", PRIORITY_STYLES[priority])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {PRIORITY_LABELS[priority]}
    </Badge>
  );
}
