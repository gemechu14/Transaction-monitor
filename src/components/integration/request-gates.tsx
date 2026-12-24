"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";

import { DetailSection } from "@/components/shared/detail-sheet";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { useTickRequestCheck } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { cn } from "@/lib/utils";
import { REQUEST_STAGE_LABELS } from "@/config/request-stages";
import type { GateCheck, RequestDetailResponse, RequestGate, RequestStage } from "@/types/integration";

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Africa/Addis_Ababa",
});

/** "before the build starts": which move a gate holds, in plain words. */
const BEFORE: Partial<Record<RequestStage, string>> = {
  BUILD: "before the build starts",
  UAT: "before user acceptance testing",
  CLOSED: "before it is released to production",
};
export const gateBefore = (opens: RequestStage) => BEFORE[opens] ?? `before it moves to ${REQUEST_STAGE_LABELS[opens]}`;

/**
 * The next gate that still has checks to tick, and whether it holds the request's very next step
 * (then that step waits for it). Null when every gate ahead is ticked. The action panel shows it
 * on top, so the checks are where the buttons are.
 */
export function nextGate(detail: RequestDetailResponse): { gate: RequestGate; blocking: boolean } | null {
  const { request, flow, gates } = detail;
  if (request.returnStage || request.stage === "CLOSED") return null;
  const at = flow.indexOf(request.stage);
  const gate = gates.find((g) => flow.indexOf(g.opens) > at && g.checks.some((c) => !c.done));
  return gate ? { gate, blocking: gate.opens === flow[at + 1] } : null;
}

/** A gate's checks, tickable, for the top of the action panel. */
export function GateChecks({ detail, gate }: { detail: RequestDetailResponse; gate: RequestGate }) {
  return <Gate detail={detail} gate={gate} state="next" />;
}

/** The SOP's gates on an API request: what must be ticked before it moves on, and who ticked what. */
export function RequestGates({ detail }: { detail: RequestDetailResponse }) {
  const { request, flow, gates } = detail;
  if (!gates.length) return null;
  const at = flow.indexOf(request.returnStage ?? request.stage);
  const passed = (g: RequestGate) => request.stage === "CLOSED" || (at >= 0 && at >= flow.indexOf(g.opens));
  const next = gates.find((g) => !passed(g));

  return (
    <DetailSection title="Gates">
      <div className="space-y-3">
        {gates.map((gate) => (
          <Gate
            key={gate.opens}
            detail={detail}
            gate={gate}
            state={passed(gate) ? "passed" : gate === next ? "next" : "later"}
          />
        ))}
      </div>
    </DetailSection>
  );
}

function Gate({ detail, gate, state }: { detail: RequestDetailResponse; gate: RequestGate; state: "passed" | "next" | "later" }) {
  const done = gate.checks.filter((c) => c.done).length;
  const total = gate.checks.length;
  return (
    <div
      className={cn(
        "rounded-xl border p-3",
        state === "next" ? "border-primary/40 bg-primary-soft/30" : "border-border",
        state === "later" && "opacity-80",
      )}
    >
      <div className="flex items-center gap-2">
        {state === "passed" ? (
          <CheckCircle2 className="size-4 text-status-success" />
        ) : (
          <ShieldCheck className={cn("size-4", state === "next" ? "text-primary" : "text-muted-foreground")} />
        )}
        <h4 className="text-sm font-semibold text-foreground">{gate.label}</h4>
        <span className="ml-auto text-xs text-muted-foreground tabular-nums">
          {state === "passed" ? "Passed" : `${done} of ${total} ticked`}
        </span>
      </div>
      {state !== "passed" && (
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-primary/10">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${(done / total) * 100}%` }} />
        </div>
      )}
      <ul className="mt-2 space-y-1">
        {gate.checks.map((check) => (
          <CheckRow key={check.key} detail={detail} check={check} />
        ))}
      </ul>
      {state === "next" && done < total && (
        <p className="mt-2 text-xs text-muted-foreground">Tick every check here {gateBefore(gate.opens)}.</p>
      )}
    </div>
  );
}

function CheckRow({ detail, check }: { detail: RequestDetailResponse; check: GateCheck }) {
  const tick = useTickRequestCheck(detail.request.id);
  const [noting, setNoting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const id = `check-${check.key}`;

  function save(done: boolean, text?: string) {
    setError(null);
    tick.mutate(
      { key: check.key, done, ...(text?.trim() ? { note: text.trim() } : {}) },
      {
        onSuccess: () => {
          setNoting(false);
          setNote("");
        },
        onError: (err) => setError(explainSaveError(err)),
      },
    );
  }

  return (
    <li className="rounded-lg px-1 py-1.5">
      <div className="flex items-start gap-2.5">
        <Checkbox
          id={id}
          className="mt-0.5"
          checked={!!check.done || noting}
          disabled={!detail.canTickChecks || tick.isPending}
          onCheckedChange={(checked) => (checked ? setNoting(true) : check.done ? save(false) : setNoting(false))}
        />
        <div className="min-w-0 flex-1">
          <label htmlFor={id} className={cn("text-sm", check.done ? "text-foreground" : "text-foreground-2")}>
            {check.label}
          </label>
          {check.done ? (
            <p className="text-xs text-muted-foreground">
              {check.done.by.name}, {dateTime.format(new Date(check.done.at))}
              {check.done.note && <span className="text-foreground-2"> · {check.done.note}</span>}
            </p>
          ) : (
            check.hint && <p className="text-xs text-muted-foreground">{check.hint}</p>
          )}
          {noting && !check.done && (
            <form
              className="mt-2 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                save(true, note);
              }}
            >
              <Input
                autoFocus
                aria-label={`Note for ${check.label}`}
                placeholder="Note, e.g. a ticket or reference (optional)"
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className="h-8 bg-card"
              />
              <Button type="submit" size="sm" disabled={tick.isPending}>
                {tick.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
                Tick
              </Button>
              <Button type="button" size="sm" variant="ghost" onClick={() => setNoting(false)}>
                Cancel
              </Button>
            </form>
          )}
          {error && <p className="mt-1 text-xs text-destructive">{error}</p>}
        </div>
      </div>
    </li>
  );
}
