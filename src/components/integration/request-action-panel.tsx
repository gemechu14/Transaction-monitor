"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { OwnerSuggestions } from "@/components/integration/owner-suggestions";
import { IntakeFields, RequestIntake as IntakeSummary } from "@/components/integration/request-intake";
import { GateChecks, nextGate } from "@/components/integration/request-gates";
import { FIELD_LABEL } from "@/components/settings/user-management-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label, RequiredMark } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { addWorkingDays, RISK_TIER_LABELS, RISK_TIERS, SIZE_LABELS, SIZES } from "@/config/intake";
import { SCORE_CRITERIA } from "@/config/request-stages";
import { useAdvanceRequest, useSaveRequestIntake } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { formatDateLabel, toISODate } from "@/lib/date";
import { intakeForm, validateIntake, type IntakeForm } from "@/lib/validation/intake";
import type {
  AdvanceRequestPayload,
  IntegrationRequest,
  IntegrationSize,
  RequestAction,
  RequestDetailResponse,
  RequestIntake,
  RiskTier,
  ScoreInput,
} from "@/types/integration";

const MIN_NOTE = 5;
/** Actions that send a request back or end it get a quieter or red button. */
const OUTLINE_ACTIONS = new Set(["info", "fail"]);

/** The weighted score, as the backend computes it. */
export function weightedScore(input: ScoreInput, weights: ScoreInput): number {
  const total = SCORE_CRITERIA.reduce((sum, { key }) => sum + input[key] * weights[key], 0);
  return Math.round(total) / 100;
}

/** A starting risk tier from the integration details: payments or restricted data are critical. */
function suggestedTier(request: IntegrationRequest, intake: RequestIntake | null = request.intake): RiskTier | null {
  if (!intake) return null;
  if (intake.classification === "RESTRICTED" || (intake.financialData && intake.personalData)) return "TIER_1";
  if (intake.classification === "CONFIDENTIAL" || request.requesterKind === "EXTERNAL") return "TIER_2";
  return "TIER_3";
}

const PRESSED = "aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-foreground";

/** "Your turn": the step's buttons plus whatever they need (a note, ratings, an owner and target date). */
export function RequestActionPanel({
  detail,
  ownerId: preferredOwner,
  assignOnly = false,
  onDone,
}: {
  detail: RequestDetailResponse;
  /** Who to put as owner to start with, e.g. the member whose page this is opened from. */
  ownerId?: string;
  /** Only the assign button: no asking for information or rejecting. */
  assignOnly?: boolean;
  /** Called after an action has saved. */
  onDone?: () => void;
}) {
  const { request, members, weights } = detail;
  const actions = assignOnly ? detail.actions.filter((a) => a.needs.includes("owner")) : detail.actions;
  const today = toISODate(new Date());
  const needs = new Set(actions.flatMap((a) => a.needs));

  const [note, setNote] = useState("");
  const [score, setScore] = useState<ScoreInput>(
    () => request.scoreInput ?? { businessValue: 3, regulatory: 1, users: 3, deadline: detail.suggestedDeadlineRating },
  );
  const [ownerId, setOwnerId] = useState(
    (preferredOwner && members.some((m) => m.id === preferredOwner) ? preferredOwner : null) ?? request.owner?.id ?? members[0]?.id ?? "",
  );
  const [targetDate, setTargetDate] = useState(request.targetDate ?? (request.neededBy && request.neededBy >= today ? request.neededBy : ""));
  const [estimate, setEstimate] = useState(String(request.estimateHours ?? 16));
  const [size, setSize] = useState<IntegrationSize | null>(request.size);
  const missingIntake = needs.has("sizing") && !request.intake;
  // Missing details are filled in right here, above the button, and saved with it.
  const inlineIntake = missingIntake && detail.canEditIntake;
  const [intake, setIntake] = useState<IntakeForm>(() => intakeForm(null, request.requesterKind === "EXTERNAL"));
  const [intakeError, setIntakeError] = useState<keyof IntakeForm | null>(null);
  const saveIntake = useSaveRequestIntake(request.id);
  const typedIntake = inlineIntake ? validateIntake(intake) : null;
  // The tier follows the details until the manager picks one.
  const [pickedTier, setPickedTier] = useState<RiskTier | null>(request.riskTier);
  const riskTier =
    pickedTier ?? suggestedTier(request, typedIntake?.success ? typedIntake.data : request.intake);
  const setRiskTier = setPickedTier;
  // The next gate with checks still open: shown here; when it holds the next step, that step waits.
  const upcoming = nextGate(detail);
  const blocked = !!upcoming?.blocking;
  const isForward = (a: RequestAction) => a.id !== "reject" && !OUTLINE_ACTIONS.has(a.id);
  const hours = Number(estimate);
  const validHours = Number.isInteger(hours) && hours >= 1 && hours <= 2000;
  const [error, setError] = useState<string | null>(null);
  const advance = useAdvanceRequest(request.id);

  function pickSize(value: IntegrationSize) {
    setSize(value);
    // The size sets the build time; start the target date from it.
    setTargetDate(addWorkingDays(today, SIZES.find((s) => s.value === value)!.days));
  }

  function setIntakeField(field: keyof IntakeForm, value: string) {
    setIntake((f) => ({ ...f, [field]: value }));
    if (intakeError === field) {
      setIntakeError(null);
      setError(null);
    }
  }

  async function run(action: RequestAction) {
    const payload: AdvanceRequestPayload = { action: action.id };
    if (note.trim()) payload.note = note.trim();
    if (action.needs.includes("score")) payload.score = score;
    if (action.needs.includes("sizing")) {
      if (!request.intake && !inlineIntake) return setError("Add the integration details first, or ask the requester for them.");
      if (typedIntake && !typedIntake.success) {
        setIntakeError(typedIntake.field);
        return setError(`Integration details: ${typedIntake.message}`);
      }
      if (!riskTier) return setError("Choose the risk tier.");
      if (!size) return setError("Choose the size: minor, major or complex.");
      payload.riskTier = riskTier;
      payload.size = size;
    }
    if (action.needs.includes("owner")) {
      if (!ownerId) return setError("Choose an owner.");
      if (!targetDate || targetDate < today) return setError("Choose a target date from today on.");
      if (!validHours) return setError("Estimate the work in whole hours, from 1 to 2,000.");
      payload.ownerId = ownerId;
      payload.targetDate = targetDate;
      payload.estimateHours = hours;
    }
    setError(null);
    if (typedIntake?.success && action.needs.includes("sizing")) {
      try {
        await saveIntake.mutateAsync(typedIntake.data);
      } catch (err) {
        return setError(explainSaveError(err));
      }
    }
    advance.mutate(payload, {
      onSuccess: () => {
        toast.success(`${request.id}: ${action.label}`);
        onDone?.();
      },
      onError: (err) => setError(explainSaveError(err)),
    });
  }

  return (
    <section className="space-y-4 rounded-xl border border-primary/40 bg-primary-soft/40 p-4">
      <h3 className="text-sm font-semibold text-foreground">{request.step}: your turn</h3>

      {needs.has("score") && (
        <div className="space-y-2.5">
          {SCORE_CRITERIA.map(({ key, label }) => (
            <div key={key} className="flex flex-wrap items-center gap-3">
              <span className="w-44 text-sm">
                {label} <span className="text-xs text-muted-foreground">{weights[key]}%</span>
              </span>
              <ToggleGroup
                variant="outline"
                size="sm"
                aria-label={label}
                value={[String(score[key])]}
                onValueChange={(value) => value[0] && setScore((s) => ({ ...s, [key]: Number(value[0]) }))}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <ToggleGroupItem
                    key={n}
                    value={String(n)}
                    className="w-8 tabular-nums aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground"
                  >
                    {n}
                  </ToggleGroupItem>
                ))}
              </ToggleGroup>
              {key === "deadline" && (
                <span className="text-xs text-muted-foreground">Suggested {detail.suggestedDeadlineRating}</span>
              )}
            </div>
          ))}
          <p className="text-sm">
            Score <span className="text-lg font-bold text-foreground tabular-nums">{weightedScore(score, weights).toFixed(2)}</span>
          </p>
        </div>
      )}

      {inlineIntake && (
        <fieldset className="space-y-3 rounded-lg border border-border bg-card p-3">
          <legend className="px-1 text-sm font-semibold">Integration details</legend>
          <p className="text-xs text-muted-foreground">
            Not filled in yet. Add them here: they set the suggested risk tier and are saved when you assign.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <IntakeFields
              form={intake}
              set={setIntakeField}
              invalid={(f) => (intakeError === f ? true : undefined)}
              external={intake.external}
              idPrefix="triage-intake"
            />
          </div>
        </fieldset>
      )}

      {/* Filled in: reviewed here, above the button, with Edit details. */}
      {needs.has("sizing") && request.intake && !assignOnly && (
        <div className="rounded-lg border border-border bg-card p-3">
          <IntakeSummary detail={detail} inPanel />
        </div>
      )}

      {missingIntake && !inlineIntake && (
        <Alert>
          <AlertDescription>
            {assignOnly
              ? "The integration details aren't filled in yet, so it can't be sized. Open the request to add them, or to ask the requester for them."
              : "The integration details aren't filled in yet. Add them below under Integration details, or use Ask for information to send it back to the requester."}
          </AlertDescription>
        </Alert>
      )}

      {needs.has("sizing") && (
        <div className="grid gap-3 sm:grid-cols-2">
          <fieldset className="space-y-1.5">
            <legend className={`${FIELD_LABEL} mb-1.5`}>Risk tier <RequiredMark className="ml-0" /></legend>
            <ToggleGroup
              variant="outline"
              size="sm"
              aria-label="Risk tier"
              value={riskTier ? [riskTier] : []}
              onValueChange={(value) => value[0] && setRiskTier(value[0] as RiskTier)}
              className="flex-col items-stretch"
            >
              {RISK_TIERS.map((t) => (
                <ToggleGroupItem key={t.value} value={t.value} className={`h-auto min-w-0 flex-col items-start py-1.5 text-left whitespace-normal ${PRESSED}`}>
                  <span className="text-sm font-medium">{RISK_TIER_LABELS[t.value]}</span>
                  <span className="text-xs font-normal text-muted-foreground">{t.hint}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>
          <fieldset className="space-y-1.5">
            <legend className={`${FIELD_LABEL} mb-1.5`}>Size <RequiredMark className="ml-0" /></legend>
            <ToggleGroup
              variant="outline"
              size="sm"
              aria-label="Size"
              value={size ? [size] : []}
              onValueChange={(value) => value[0] && pickSize(value[0] as IntegrationSize)}
              className="flex-col items-stretch"
            >
              {SIZES.map((t) => (
                <ToggleGroupItem key={t.value} value={t.value} className={`h-auto min-w-0 flex-col items-start py-1.5 text-left whitespace-normal ${PRESSED}`}>
                  <span className="text-sm font-medium">
                    {SIZE_LABELS[t.value]} <span className="font-normal text-muted-foreground">· {t.days} working days</span>
                  </span>
                  <span className="text-xs font-normal text-muted-foreground">{t.hint}</span>
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>
          {size && targetDate && (
            <p className="text-xs text-muted-foreground sm:col-span-2">
              Build and test by {formatDateLabel(targetDate)}, {SIZES.find((s) => s.value === size)!.days} working days from
              today. Change the target date below if it needs longer.
            </p>
          )}
        </div>
      )}

      {needs.has("owner") && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="request-owner" className={FIELD_LABEL} required>
              Owner
            </Label>
            <Select
              items={Object.fromEntries(members.map((m) => [m.id, m.name]))}
              value={ownerId}
              onValueChange={(value) => setOwnerId(value as string)}
            >
              <SelectTrigger id="request-owner" className="w-full">
                <SelectValue placeholder="Choose an owner" />
              </SelectTrigger>
              <SelectContent>
                {members.map((m) => (
                  <SelectItem key={m.id} value={m.id}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="request-target" className={FIELD_LABEL} required>
              Target date
            </Label>
            <Input
              id="request-target"
              type="date"
              min={today}
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="request-estimate" className={FIELD_LABEL}>
              Estimate (hours)
            </Label>
            <Input
              id="request-estimate"
              inputMode="numeric"
              value={estimate}
              aria-invalid={!validHours || undefined}
              onChange={(e) => setEstimate(e.target.value)}
            />
          </div>
          <div className="sm:col-span-3">
            <OwnerSuggestions
              params={{
                requestId: request.id,
                estimateHours: validHours ? hours : undefined,
                targetDate: targetDate >= today ? targetDate : undefined,
              }}
              selected={ownerId}
              onPick={setOwnerId}
            />
          </div>
        </div>
      )}

      {/* Only the gate this step needs; later gates wait in the request's Gates section. */}
      {upcoming?.blocking && (
        <div className="space-y-1.5">
          <GateChecks detail={detail} gate={upcoming.gate} />
          <p className="text-xs text-muted-foreground">
            {actions.filter(isForward).map((a) => a.label).join(", ") || "The next step"} waits until these are ticked.
            {!detail.canTickChecks && " The owner or the manager ticks these."}
          </p>
        </div>
      )}

      <div className="space-y-1.5">
        <Label htmlFor="request-note" className={FIELD_LABEL}>
          {request.stage === "INFO_NEEDED" ? "Information" : "Note"}
        </Label>
        <Textarea
          id="request-note"
          className="min-h-16 bg-card"
          maxLength={2000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        {needs.has("note") && (
          <p className="text-xs text-muted-foreground">Required when you reject, send back or ask for information.</p>
        )}
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-wrap gap-2">
        {actions.map((action) => {
          const busy =
            (advance.isPending && advance.variables?.action === action.id) ||
            (saveIntake.isPending && action.needs.includes("sizing"));
          return (
            <Button
              key={action.id}
              size="sm"
              variant={action.id === "reject" ? "destructive" : OUTLINE_ACTIONS.has(action.id) ? "outline" : "default"}
              disabled={
                advance.isPending ||
                saveIntake.isPending ||
                (action.needs.includes("note") && note.trim().length < MIN_NOTE) ||
                (action.needs.includes("sizing") && missingIntake && !inlineIntake) ||
                (blocked && isForward(action))
              }
              onClick={() => run(action)}
            >
              {busy && <Loader2 className="animate-spin" data-icon="inline-start" />}
              {action.label}
            </Button>
          );
        })}
      </div>
    </section>
  );
}
