"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Loader2, Siren } from "lucide-react";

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
import { SearchableSelect } from "@/components/ui/searchable-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SEVERITIES, SEVERITY_HINTS } from "@/config/incidents";
import { useReportIncident } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { validateIncident, type IncidentForm } from "@/lib/validation/incidents";
import type { IncidentSeverity, IncidentsResponse } from "@/types/incidents";

const NONE = "none";

/** Anyone on the team reports an incident; with no owner chosen, whoever is on call gets it. */
export function ReportIncidentDialog({
  lists,
  onClose,
  onReported,
}: {
  lists: Pick<IncidentsResponse, "apis" | "members" | "onCall">;
  onClose: () => void;
  onReported: (id: string) => void;
}) {
  const [form, setForm] = useState<IncidentForm>({
    title: "",
    severity: "SEV3",
    apiId: "",
    partner: "",
    impact: "",
    ownerId: "",
  });
  const [error, setError] = useState<{ field?: keyof IncidentForm; message: string } | null>(null);
  const report = useReportIncident();

  const set = <K extends keyof IncidentForm>(field: K, value: IncidentForm[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (!error?.field || error.field === field) setError(null);
  };
  const invalid = (field: keyof IncidentForm) => error?.field === field || undefined;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateIncident(form);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      return;
    }
    try {
      const { id } = await report.mutateAsync(check.data);
      onReported(id);
    } catch (err) {
      setError({ message: err instanceof AuthApiError ? err.message : "Something went wrong. Please try again." });
    }
  }

  const field = (id: keyof IncidentForm, label: string, control: ReactNode, hint?: string, className = "space-y-1.5") => (
    <div className={className}>
      <Label htmlFor={`incident-${id}`} className={FIELD_LABEL}>
        {label}
      </Label>
      {control}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
  const apiNames = new Map(lists.apis.map((a) => [a.id, a.name]));
  const autoOwner = lists.onCall ? `On call: ${lists.onCall.name}` : "Nobody (anyone can pick it up)";

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[600px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <Siren className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Report an incident</DialogTitle>
            <DialogDescription className="text-[13px]">
              Say what is broken and who is affected. The owner acknowledges it, fixes it and records the root cause.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid max-h-[calc(100dvh-160px)] gap-4 overflow-y-auto px-6 sm:grid-cols-2"
        >
          {field(
            "title",
            "What is wrong",
            <Input
              id="incident-title"
              value={form.title}
              placeholder="Telebirr transfers time out"
              aria-invalid={invalid("title")}
              onChange={(e) => set("title", e.target.value)}
            />,
            undefined,
            "space-y-1.5 sm:col-span-2",
          )}

          <fieldset className="space-y-1.5 sm:col-span-2">
            <legend className={`${FIELD_LABEL} mb-1.5 font-medium`}>Severity</legend>
            <ToggleGroup
              variant="outline"
              aria-label="Severity"
              value={[form.severity]}
              onValueChange={(v) => v[0] && set("severity", v[0] as IncidentSeverity)}
              className="flex flex-wrap justify-start gap-1.5"
            >
              {SEVERITIES.map((s) => (
                <ToggleGroupItem key={s} value={s} className="aria-pressed:bg-primary-soft aria-pressed:text-primary-strong">
                  {s}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-xs text-muted-foreground">{SEVERITY_HINTS[form.severity]}</p>
          </fieldset>

          {field(
            "apiId",
            "API",
            <SearchableSelect
              aria-label="API"
              items={[NONE, ...lists.apis.map((a) => a.id)]}
              value={form.apiId || NONE}
              onValueChange={(v) => set("apiId", v === NONE ? "" : v)}
              getLabel={(v) => (v === NONE ? "Not one API" : (apiNames.get(v) ?? v))}
              placeholder="Search APIs"
              className="w-full"
            />,
          )}
          {field(
            "partner",
            "Partner or bank",
            <Input
              id="incident-partner"
              value={form.partner ?? ""}
              placeholder="Ethio telecom"
              aria-invalid={invalid("partner")}
              onChange={(e) => set("partner", e.target.value)}
            />,
            "Optional.",
          )}

          {field(
            "impact",
            "Who or what is affected",
            <Textarea
              id="incident-impact"
              rows={3}
              value={form.impact}
              placeholder="Mobile app users can't send money to wallets since 10:40."
              aria-invalid={invalid("impact")}
              onChange={(e) => set("impact", e.target.value)}
            />,
            undefined,
            "space-y-1.5 sm:col-span-2",
          )}

          {field(
            "ownerId",
            "Owner",
            <Select value={form.ownerId || NONE} onValueChange={(v) => set("ownerId", v === NONE ? "" : String(v))}>
              <SelectTrigger id="incident-ownerId" className="w-full">
                <SelectValue>{(v: string) => (v === NONE ? autoOwner : (lists.members.find((m) => m.id === v)?.name ?? v))}</SelectValue>
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>{autoOwner}</SelectItem>
                {lists.members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
            "Left as is, the person on call this week owns it.",
            "space-y-1.5 sm:col-span-2",
          )}

          {error && (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 sm:col-span-2 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={report.isPending}>
              {report.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Report incident
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
