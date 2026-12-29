"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { ClipboardPen, FileWarning, Loader2, Pencil } from "lucide-react";
import { toast } from "sonner";

import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
import { DetailFields, DetailSection } from "@/components/shared/detail-sheet";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  CLASSIFICATION_LABELS,
  CONNECTIVITY_LABELS,
  DATA_FLOW_LABELS,
  RISK_TIER_LABELS,
  RISK_TIER_STYLES,
  SIZE_LABELS,
  STYLE_LABELS,
} from "@/config/intake";
import { useSaveRequestIntake } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { cn } from "@/lib/utils";
import { intakeForm, validateIntake, type IntakeForm } from "@/lib/validation/intake";
import type { IntegrationRequest, RequestDetailResponse } from "@/types/integration";

const YES_NO = { yes: "Yes", no: "No" };
/** The select's value while nothing is chosen. */
const NONE = "none";

export function RiskTierBadge({ tier }: { tier: NonNullable<IntegrationRequest["riskTier"]> }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-medium", RISK_TIER_STYLES[tier])}>
      {RISK_TIER_LABELS[tier]}
    </span>
  );
}

/** True when the step being taken sizes the request: its action panel then shows the integration details. */
export const sizesRequest = (detail: RequestDetailResponse) => detail.actions.some((a) => a.needs.includes("sizing"));

/**
 * The request form's integration details, with Add or Edit for whoever may fill them in.
 * `inPanel`: shown inside triage's action panel, above Score and assign. Elsewhere it steps aside
 * while that panel shows them, so they appear once.
 */
export function RequestIntake({ detail, inPanel = false }: { detail: RequestDetailResponse; inPanel?: boolean }) {
  const { request } = detail;
  const [editing, setEditing] = useState(false);
  const intake = request.intake;
  const external = request.requesterKind === "EXTERNAL";
  if (!inPanel && sizesRequest(detail)) return null;

  return (
    <DetailSection title="Integration details">
      {intake ? (
        <DetailFields
          fields={[
            { label: "Business Owner", value: intake.businessOwner, wide: true },
            { label: "Data flow", value: DATA_FLOW_LABELS[intake.dataFlow] },
            { label: "Classification", value: CLASSIFICATION_LABELS[intake.classification] },
            { label: "Customer personal data", value: intake.personalData ? "Yes" : "No" },
            { label: "Account or transaction data", value: intake.financialData ? "Yes" : "No" },
            { label: "Connectivity", value: CONNECTIVITY_LABELS[intake.connectivity] },
            { label: "Style", value: STYLE_LABELS[intake.style] },
            ...(external || intake.country ? [{ label: "Company country", value: intake.country }] : []),
            ...(external || intake.serverLocation ? [{ label: "Their servers", value: intake.serverLocation }] : []),
            ...(request.riskTier ? [{ label: "Risk tier", value: <RiskTierBadge tier={request.riskTier} /> }] : []),
            ...(request.size
              ? [{ label: "Size", value: `${SIZE_LABELS[request.size]}, ${request.buildDays} working days to build and test` }]
              : []),
          ]}
        />
      ) : (
        <div className="flex items-start gap-3 rounded-xl border border-dashed border-border px-4 py-3">
          <FileWarning className="mt-0.5 size-4 shrink-0 text-status-pending" />
          <p className="text-sm text-muted-foreground">
            Not filled in yet: Business Owner, data, connectivity and style. The manager needs them to assign the request.
          </p>
        </div>
      )}
      {detail.canEditIntake && (
        <Button variant="outline" size="sm" className="self-start" onClick={() => setEditing(true)}>
          {intake ? <Pencil data-icon="inline-start" /> : <ClipboardPen data-icon="inline-start" />}
          {intake ? "Edit details" : "Add details"}
        </Button>
      )}
      {editing && <IntakeDialog detail={detail} external={external} onClose={() => setEditing(false)} />}
    </DetailSection>
  );
}

function IntakeDialog({ detail, external, onClose }: { detail: RequestDetailResponse; external: boolean; onClose: () => void }) {
  const { request } = detail;
  const [form, setForm] = useState<IntakeForm>(() => intakeForm(request.intake, external));
  const [error, setError] = useState<{ field?: keyof IntakeForm; message: string } | null>(null);
  const save = useSaveRequestIntake(request.id);

  const set = (field: keyof IntakeForm, value: string) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (!error?.field || error.field === field) setError(null);
  };
  const invalid = (field: keyof IntakeForm) => error?.field === field || undefined;

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = validateIntake(form);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      return;
    }
    try {
      await save.mutateAsync(check.data);
      toast.success("Integration details saved");
      onClose();
    } catch (err) {
      setError({ message: explainSaveError(err) });
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[600px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <ClipboardPen className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Integration details</DialogTitle>
            <DialogDescription className="text-[13px]">
              What security and the team need to review {request.id}: who owns it, what data moves and how it connects.
            </DialogDescription>
          </div>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="grid max-h-[calc(100dvh-180px)] gap-4 overflow-y-auto px-6 sm:grid-cols-2">
          <IntakeFields form={form} set={set} invalid={invalid} external={external} />
          {error && (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 sm:col-span-2 max-[620px]:[&>*]:flex-1">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" />}
              Save details
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** The integration details' fields, laid out for a two-column grid. Used by the dialog and by triage. */
export function IntakeFields({
  form,
  set,
  invalid,
  external,
  idPrefix = "intake",
}: {
  form: IntakeForm;
  set: (field: keyof IntakeForm, value: string) => void;
  invalid: (field: keyof IntakeForm) => true | undefined;
  external: boolean;
  idPrefix?: string;
}) {
  const field = (id: keyof IntakeForm, label: string, control: ReactNode, wide = false) => (
    <div className={cn("space-y-1.5", wide && "sm:col-span-2")}>
      <Label htmlFor={`${idPrefix}-${id}`} className={FIELD_LABEL} required={id !== "serverLocation" && (id !== "country" || form.external)}>
        {label}
      </Label>
      {control}
    </div>
  );

  const choice = (id: keyof IntakeForm, label: string, options: Record<string, string>, placeholder: string) =>
    field(
      id,
      label,
      <Select
        items={{ [NONE]: placeholder, ...options }}
        value={String(form[id]) || NONE}
        onValueChange={(v) => set(id, !v || v === NONE ? "" : (v as string))}
      >
        <SelectTrigger id={`${idPrefix}-${id}`} className="w-full" aria-invalid={invalid(id)}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {Object.entries(options).map(([value, text]) => (
            <SelectItem key={value} value={value}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>,
    );

  return (
    <>
      {field(
        "businessOwner",
        "Business Owner (owns it after go-live)",
        <Input
          id={`${idPrefix}-businessOwner`}
          placeholder="e.g. Meron Tadesse, Digital Channels"
          maxLength={80}
          value={form.businessOwner}
          aria-invalid={invalid("businessOwner")}
          onChange={(e) => set("businessOwner", e.target.value)}
        />,
        true,
      )}
      {choice("dataFlow", "Data flow", DATA_FLOW_LABELS, "Choose")}
      {choice("classification", "Data classification", CLASSIFICATION_LABELS, "Choose")}
      {choice("personalData", "Customer personal data?", YES_NO, "Choose")}
      {choice("financialData", "Account, balance or transaction data?", YES_NO, "Choose")}
      {choice("connectivity", "Connectivity", CONNECTIVITY_LABELS, "Choose")}
      {choice("style", "Integration style", STYLE_LABELS, "Choose")}
      {field(
        "country",
        external ? "Company country" : "Company country (if any)",
        <Input
          id={`${idPrefix}-country`}
          placeholder="e.g. Ethiopia"
          maxLength={60}
          value={form.country}
          aria-invalid={invalid("country")}
          onChange={(e) => set("country", e.target.value)}
        />,
      )}
      {field(
        "serverLocation",
        "Their servers (country, city)",
        <Input
          id={`${idPrefix}-serverLocation`}
          placeholder="e.g. Kenya, Nairobi"
          maxLength={120}
          value={form.serverLocation}
          aria-invalid={invalid("serverLocation")}
          onChange={(e) => set("serverLocation", e.target.value)}
        />,
      )}
    </>
  );
}
