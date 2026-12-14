import { Badge } from "@/components/ui/badge";
import { STATUS_CONFIG, type TransactionStatus } from "@/config/status";
import { cn } from "@/lib/utils";

/** A transaction status pill: coloured dot plus label, using the `status-*` theme tokens. */
export function StatusBadge({
  status,
  className,
}: {
  status: TransactionStatus;
  className?: string;
}) {
  const config = STATUS_CONFIG[status];

  return (
    <Badge variant="secondary" className={cn(config.badgeClassName, className)}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", config.dotClassName)} />
      {config.label}
    </Badge>
  );
}
