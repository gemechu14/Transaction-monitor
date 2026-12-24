import { FIELD_LABEL } from "@/components/settings/user-management-card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

/** "Why are you making this change?": required on every edit and delete of an API. */
export function ReasonField({
  value,
  onChange,
  invalid,
  hint,
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  invalid?: boolean;
  /** Who reads it, e.g. "The manager reads this before approving." */
  hint?: string;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor="change-reason" className={FIELD_LABEL} required>
        Why are you making this change?
      </Label>
      <Textarea
        id="change-reason"
        className="min-h-16"
        maxLength={500}
        placeholder="e.g. Ethiopian Airlines renamed the booking field"
        aria-invalid={invalid || undefined}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
      <p className="text-xs text-muted-foreground">{hint ?? "Kept in the API's history with the change."}</p>
    </div>
  );
}
