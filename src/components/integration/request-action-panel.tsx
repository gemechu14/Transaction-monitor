"use client";

import { useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { OwnerSuggestions } from "@/components/integration/owner-suggestions";
import { FIELD_LABEL } from "@/components/settings/user-management-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { SCORE_CRITERIA } from "@/config/request-stages";
import { useAdvanceRequest } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { toISODate } from "@/lib/date";
import type { AdvanceRequestPayload, RequestAction, RequestDetailResponse, ScoreInput } from "@/types/integration";

const MIN_NOTE = 5;
/** Actions that send a request back or end it get a quieter or red button. */
const OUTLINE_ACTIONS = new Set(["info", "fail"]);

/** The weighted score, as the backend computes it. */
export function weightedScore(input: ScoreInput, weights: ScoreInput): number {
  const total = SCORE_CRITERIA.reduce((sum, { key }) => sum + input[key] * weights[key], 0);
  return Math.round(total) / 100;
}

/** "Your turn": the step's buttons plus whatever they need (a note, ratings, an owner and target date). */
export function RequestActionPanel({ detail }: { detail: RequestDetailResponse }) {
  const { request, actions, members, weights } = detail;
  const today = toISODate(new Date());
  const needs = new Set(actions.flatMap((a) => a.needs));

  const [note, setNote] = useState("");
  const [score, setScore] = useState<ScoreInput>(
    () => request.scoreInput ?? { businessValue: 3, regulatory: 1, users: 3, deadline: detail.suggestedDeadlineRating },
  );
  const [ownerId, setOwnerId] = useState(request.owner?.id ?? members[0]?.id ?? "");
  const [targetDate, setTargetDate] = useState(request.targetDate ?? (request.neededBy >= today ? request.neededBy : ""));
  const [estimate, setEstimate] = useState(String(request.estimateHours ?? 16));
  const hours = Number(estimate);
  const validHours = Number.isInteger(hours) && hours >= 1 && hours <= 2000;
  const [error, setError] = useState<string | null>(null);
  const advance = useAdvanceRequest(request.id);

  function run(action: RequestAction) {
    const payload: AdvanceRequestPayload = { action: action.id };
    if (note.trim()) payload.note = note.trim();
    if (action.needs.includes("score")) payload.score = score;
    if (action.needs.includes("owner")) {
      if (!ownerId) return setError("Choose an owner.");
      if (!targetDate || targetDate < today) return setError("Choose a target date from today on.");
      if (!validHours) return setError("Estimate the work in whole hours, from 1 to 2,000.");
      payload.ownerId = ownerId;
      payload.targetDate = targetDate;
      payload.estimateHours = hours;
    }
    setError(null);
    advance.mutate(payload, {
      onSuccess: () => toast.success(`${request.id}: ${action.label}`),
      onError: (err) => setError(err instanceof AuthApiError ? err.message : "Something went wrong. Please try again."),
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

      {needs.has("owner") && (
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label htmlFor="request-owner" className={FIELD_LABEL}>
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
            <Label htmlFor="request-target" className={FIELD_LABEL}>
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
          const busy = advance.isPending && advance.variables?.action === action.id;
          return (
            <Button
              key={action.id}
              size="sm"
              variant={action.id === "reject" ? "destructive" : OUTLINE_ACTIONS.has(action.id) ? "outline" : "default"}
              disabled={advance.isPending || (action.needs.includes("note") && note.trim().length < MIN_NOTE)}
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
