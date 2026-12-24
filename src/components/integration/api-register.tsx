"use client";

import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ClipboardList, Loader2 } from "lucide-react";

import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
import { ReasonField } from "@/components/integration/reason-field";
import { DetailFields } from "@/components/shared/detail-sheet";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { dueLabel, isLiveApi } from "@/config/api-stages";
import { useUpdateApi } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { addisDay, formatFullDate } from "@/lib/date";
import { registerSchema, type RegisterValues } from "@/lib/validation/api-catalog";
import { checkReason } from "@/lib/validation/reason";
import type { CatalogApi } from "@/types/integration";

/** The register as the form edits it: empty strings for empty fields, dates as "2027-06-30". */
export function registerValues(api: CatalogApi | null): RegisterValues {
  return {
    itsmTicket: api?.itsmTicket ?? "",
    vpnDetails: api?.vpnDetails ?? "",
    contractExpiry: api?.contractExpiry?.slice(0, 10) ?? "",
    nextReview: api?.nextReview?.slice(0, 10) ?? "",
  };
}

/** Whether any register field is filled in, so the form opens that part. */
export const hasRegister = (api: CatalogApi | null) =>
  !!(api?.itsmTicket || api?.vpnDetails || api?.contractExpiry || api?.nextReview);

/** ITSM ticket, VPN details and the two dates, laid out for a two-column form. */
export function RegisterFields({
  values,
  onChange,
  invalid,
}: {
  values: RegisterValues;
  onChange: (field: keyof RegisterValues, value: string) => void;
  invalid?: (field: keyof RegisterValues) => true | undefined;
}) {
  const label = (field: keyof RegisterValues, text: string) => (
    <Label htmlFor={`api-${field}`} className={FIELD_LABEL}>
      {text}
    </Label>
  );
  return (
    <>
      <div className="space-y-1.5">
        {label("itsmTicket", "ITSM ticket")}
        <Input
          id="api-itsmTicket"
          placeholder="CHG-2026-0118"
          aria-invalid={invalid?.("itsmTicket")}
          value={values.itsmTicket}
          onChange={(e) => onChange("itsmTicket", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        {label("contractExpiry", "Contract expiry")}
        <Input
          id="api-contractExpiry"
          type="date"
          aria-invalid={invalid?.("contractExpiry")}
          value={values.contractExpiry}
          onChange={(e) => onChange("contractExpiry", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        {label("nextReview", "Next review")}
        <Input
          id="api-nextReview"
          type="date"
          aria-invalid={invalid?.("nextReview")}
          value={values.nextReview}
          onChange={(e) => onChange("nextReview", e.target.value)}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        {label("vpnDetails", "VPN details")}
        <Textarea
          id="api-vpnDetails"
          className="min-h-16"
          placeholder="Tunnel type, the partner's side, who set it up"
          aria-invalid={invalid?.("vpnDetails")}
          value={values.vpnDetails}
          onChange={(e) => onChange("vpnDetails", e.target.value)}
        />
      </div>
    </>
  );
}

/** A register date with a warning when it is close or past. */
function DueDate({ date, today }: { date: string | null; today: string }) {
  if (!date) return null;
  const due = dueLabel(date, today);
  return (
    <span className="flex flex-wrap items-center gap-1.5">
      {formatFullDate(date)}
      {due && (
        <Badge variant={due.overdue ? "destructive" : "warning"} className="font-medium">
          {due.label}
        </Badge>
      )}
    </span>
  );
}

/** The register on the API page: what was filled in, and dates that are due soon. */
export function RegisterSummary({ api }: { api: CatalogApi }) {
  const today = addisDay(new Date().toISOString());
  return (
    <DetailFields
      fields={[
        { label: "ITSM ticket", value: api.itsmTicket },
        { label: "Contract expiry", value: <DueDate date={api.contractExpiry} today={today} /> },
        { label: "Next review", value: <DueDate date={api.nextReview} today={today} />, wide: true },
        { label: "VPN details", value: api.vpnDetails && <span className="font-normal whitespace-pre-line">{api.vpnDetails}</span>, wide: true },
      ]}
    />
  );
}

/**
 * Edits only the register. Says why, like every API change; a member's change to a live
 * API waits for the manager. Mount it fresh for each open.
 */
export function RegisterDialog({ api, needsApproval, onClose }: { api: CatalogApi; needsApproval: boolean; onClose: () => void }) {
  const [values, setValues] = useState<RegisterValues>(() => registerValues(api));
  const [reason, setReason] = useState("");
  const [error, setError] = useState<{ field?: keyof RegisterValues; message: string } | null>(null);
  const save = useUpdateApi();

  const set = (field: keyof RegisterValues, value: string) => {
    setValues((v) => ({ ...v, [field]: value }));
    setError(null);
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = registerSchema.safeParse(values);
    if (!check.success) {
      const issue = check.error.issues[0];
      setError({ field: issue.path[0] as keyof RegisterValues, message: issue.message });
      return;
    }
    const why = checkReason(reason);
    if ("error" in why) {
      setError({ message: why.error });
      return;
    }
    try {
      const result = await save.mutateAsync({ id: api.id, payload: check.data, reason: why.reason });
      toast.success(result.pending ? "Sent to the manager for approval" : "Register saved", {
        description: result.pending ? "The API stays as it is until they approve." : undefined,
      });
      onClose();
    } catch (err) {
      setError({ message: err instanceof AuthApiError ? err.message : "Something went wrong. Please try again." });
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[560px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <ClipboardList className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Register for {api.name}</DialogTitle>
            <DialogDescription className="text-[13px]">
              {needsApproval && isLiveApi(api.stage)
                ? "This API is live, so your change goes to the manager for approval."
                : "Fill in what you know; the rest can wait."}
            </DialogDescription>
          </div>
        </DialogHeader>
        <form onSubmit={handleSubmit} noValidate className="grid gap-4 px-6 sm:grid-cols-2">
          <RegisterFields values={values} onChange={set} invalid={(f) => error?.field === f || undefined} />
          <ReasonField
            className="sm:col-span-2"
            value={reason}
            onChange={(v) => {
              setReason(v);
              if (!error?.field) setError(null);
            }}
            hint={needsApproval ? "The manager reads this before approving." : "Kept in the API's history with the change."}
          />
          {error && (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}
          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 sm:col-span-2">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
