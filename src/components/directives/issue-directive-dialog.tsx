"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Loader2, Send } from "lucide-react";

import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { PRIORITY_LABELS, TASK_PRIORITIES } from "@/config/priority";
import { useIssueDirective } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { toISODate } from "@/lib/date";
import { validateDirective, type DirectiveForm } from "@/lib/validation/directives";
import type { TaskPriority } from "@/types/priority";

/** A director sends an order to the integration manager. */
export function IssueDirectiveDialog({ onClose, onIssued }: { onClose: () => void; onIssued: (id: string) => void }) {
  const today = toISODate(new Date());
  const [form, setForm] = useState<DirectiveForm>({ title: "", detail: "", priority: "HIGH", dueDate: "", today });
  const [error, setError] = useState<{ field?: keyof DirectiveForm; message: string } | null>(null);
  const issue = useIssueDirective();

  const set = <K extends keyof DirectiveForm>(field: K, value: DirectiveForm[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (!error?.field || error.field === field) setError(null);
  };
  const invalid = (field: keyof DirectiveForm) => error?.field === field || undefined;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateDirective(form);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      return;
    }
    try {
      const { id } = await issue.mutateAsync(check.data);
      onIssued(id);
    } catch (err) {
      setError({ message: err instanceof AuthApiError ? err.message : "Something went wrong. Please try again." });
    }
  }

  const field = (id: keyof DirectiveForm, label: string, control: ReactNode, hint?: string) => (
    <div className="space-y-1.5">
      <Label htmlFor={`directive-${id}`} className={FIELD_LABEL}>
        {label}
      </Label>
      {control}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[560px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <Send className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Issue a directive</DialogTitle>
            <DialogDescription className="text-[13px]">
              The integration manager accepts it, puts people on it and reports back. You confirm when it is done.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid max-h-[calc(100dvh-160px)] gap-4 overflow-y-auto px-6">
          {field(
            "title",
            "What is needed",
            <Input
              id="directive-title"
              value={form.title}
              placeholder="Expose the loan repayment API to the mobile app"
              aria-invalid={invalid("title")}
              onChange={(e) => set("title", e.target.value)}
            />,
          )}
          {field(
            "detail",
            "Result you expect",
            <Textarea
              id="directive-detail"
              rows={5}
              value={form.detail}
              placeholder="Who will use it, what it must do and how you will know it is done."
              aria-invalid={invalid("detail")}
              onChange={(e) => set("detail", e.target.value)}
            />,
          )}
          <fieldset className="space-y-1.5">
            <legend className={`${FIELD_LABEL} mb-1.5 font-medium`}>Priority</legend>
            <ToggleGroup
              variant="outline"
              aria-label="Priority"
              value={[form.priority]}
              onValueChange={(v) => v[0] && set("priority", v[0] as TaskPriority)}
              className="flex flex-wrap justify-start gap-1.5"
            >
              {TASK_PRIORITIES.map((p) => (
                <ToggleGroupItem key={p} value={p} className="aria-pressed:bg-primary-soft aria-pressed:text-primary-strong">
                  {PRIORITY_LABELS[p]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>
          {field(
            "dueDate",
            "Needed by",
            <Input
              id="directive-dueDate"
              type="date"
              min={today}
              value={form.dueDate}
              aria-invalid={invalid("dueDate")}
              onChange={(e) => set("dueDate", e.target.value)}
              className="sm:w-56"
            />,
          )}
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={issue.isPending}>
              {issue.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Send to the manager
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
