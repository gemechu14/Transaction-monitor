import { FlaskConical } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const DEFAULT_TITLE =
  "These figures are generated sample data, not real WSO2 transactions. They will be replaced once the backend provides this data.";

/**
 * Marks a page or card whose figures come from mock data, so nobody reads them as real.
 * Remove it from a page once that page is wired to a real API.
 */
export function SampleDataBadge({
  className,
  title = DEFAULT_TITLE,
  label = "Sample data",
}: {
  className?: string;
  title?: string;
  /** e.g. "Partly sample data" for pages that mix real and sample figures. */
  label?: string;
}) {
  return (
    <Badge
      variant="outline"
      title={title}
      className={cn(
        "h-6 gap-1.5 px-2.5 border-amber-300 bg-amber-50 text-amber-800",
        "dark:border-amber-400/30 dark:bg-amber-400/10 dark:text-amber-300",
        className,
      )}
    >
      <FlaskConical data-icon="inline-start" aria-hidden="true" />
      {label}
    </Badge>
  );
}
