"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Flag, Loader2 } from "lucide-react";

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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { MILESTONE_KINDS, MILESTONE_LABELS } from "@/config/impact";
import { useAddMilestone, useMembers } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { addisDay } from "@/lib/date";
import { validateMilestone, type MilestoneForm } from "@/lib/validation/impact";
import type { MilestoneKind } from "@/types/impact";

const NOBODY = "team";

/** The manager records something the team achieved. API milestones are also added when an API reaches production. */
export function MilestoneDialog({ onClose }: { onClose: () => void }) {
  const today = addisDay(new Date().toISOString());
  const [form, setForm] = useState<MilestoneForm>({ title: "", detail: "", kind: "API", date: today, byId: "", today });
  const [error, setError] = useState<{ field?: keyof MilestoneForm; message: string } | null>(null);
  const add = useAddMilestone();
  const members = (useMembers().data?.rows ?? []).filter((m) => m.active);

  const set = <K extends keyof MilestoneForm>(field: K, value: MilestoneForm[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (!error?.field || error.field === field) setError(null);
  };
  const invalid = (field: keyof MilestoneForm) => error?.field === field || undefined;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateMilestone(form);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      return;
    }
    try {
      await add.mutateAsync(check.data);
      onClose();
    } catch (err) {
      setError({ message: err instanceof AuthApiError ? err.message : "Something went wrong. Please try again." });
    }
  }

  const field = (id: keyof MilestoneForm, label: string, control: ReactNode, className = "space-y-1.5") => (
    <div className={className}>
      <Label htmlFor={`milestone-${id}`} className={FIELD_LABEL}>
        {label}
      </Label>
      {control}
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[560px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <Flag className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Add a milestone</DialogTitle>
            <DialogDescription className="text-[13px]">
              Something the team achieved that directors should see: a launch, a new partner, a reliability win.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="grid max-h-[calc(100dvh-160px)] gap-4 overflow-y-auto px-6 sm:grid-cols-2">
          {field(
            "title",
            "What was achieved",
            <Input
              id="milestone-title"
              value={form.title}
              placeholder="Loan repayment API live for the mobile app"
              aria-invalid={invalid("title")}
              onChange={(e) => set("title", e.target.value)}
            />,
            "space-y-1.5 sm:col-span-2",
          )}
          <fieldset className="space-y-1.5 sm:col-span-2">
            <legend className={`${FIELD_LABEL} mb-1.5 font-medium`}>Kind</legend>
            <ToggleGroup
              variant="outline"
              aria-label="Kind"
              value={[form.kind]}
              onValueChange={(v) => v[0] && set("kind", v[0] as MilestoneKind)}
              className="flex flex-wrap justify-start gap-1.5"
            >
              {MILESTONE_KINDS.map((k) => (
                <ToggleGroupItem key={k} value={k} className="aria-pressed:bg-primary-soft aria-pressed:text-primary-strong">
                  {MILESTONE_LABELS[k]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>
          {field(
            "date",
            "Date",
            <Input
              id="milestone-date"
              type="date"
              max={today}
              value={form.date}
              aria-invalid={invalid("date")}
              onChange={(e) => set("date", e.target.value)}
            />,
          )}
          {field(
            "byId",
            "Credit to",
            <Select value={form.byId || NOBODY} onValueChange={(v) => set("byId", v === NOBODY ? "" : String(v))}>
              <SelectTrigger id="milestone-byId" className="w-full">
                <SelectValue>{(v: string) => (v === NOBODY ? "The whole team" : (members.find((m) => m.id === v)?.name ?? v))}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NOBODY}>The whole team</SelectItem>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {field(
            "detail",
            "Detail (optional)",
            <Textarea
              id="milestone-detail"
              rows={3}
              value={form.detail}
              aria-invalid={invalid("detail")}
              onChange={(e) => set("detail", e.target.value)}
            />,
            "space-y-1.5 sm:col-span-2",
          )}
          {error && (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 sm:col-span-2 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={add.isPending}>
              {add.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Add milestone
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
