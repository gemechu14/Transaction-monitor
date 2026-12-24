"use client";

import { useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { explainSaveError } from "@/lib/api/error-message";

/** The note a step asks for, checked against its shortest length. */
export function noteProblem(note: string, minNote: number, prompt: string): string | null {
  return note.trim().length < minNote ? `${prompt} in at least ${minNote} characters.` : null;
}

export interface Step<Id extends string> {
  id: Id;
  label: string;
  /** Shortest note the step takes; 0 means optional. */
  minNote: number;
  notePrompt: string;
}

/**
 * The next steps open to the caller on a record. Choosing one opens a note box;
 * steps that need a note can't go ahead without one.
 */
export function StepActions<Id extends string>({
  steps,
  onRun,
  danger = [],
  hint,
  maxNote = 1000,
}: {
  steps: Step<Id>[];
  /** Resolves when done; throws with the message to show. */
  onRun: (id: Id, note: string) => Promise<unknown>;
  /** Steps that undo or cancel, drawn as destructive. */
  danger?: Id[];
  /** Extra text under the buttons for the chosen step, e.g. what must happen first. */
  hint?: (id: Id) => ReactNode;
  maxNote?: number;
}) {
  const [step, setStep] = useState<Step<Id> | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [running, setRunning] = useState(false);

  if (!steps.length) return null;

  async function go() {
    if (!step) return;
    const problem = noteProblem(note, step.minNote, step.notePrompt);
    if (problem) {
      setError(problem);
      return;
    }
    setRunning(true);
    try {
      await onRun(step.id, note.trim());
      setStep(null);
      setNote("");
    } catch (err) {
      setError(explainSaveError(err));
    } finally {
      setRunning(false);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border bg-muted/40 p-3">
      <div className="flex flex-wrap gap-2">
        {steps.map((s, i) => (
          <Button
            key={s.id}
            variant={i === 0 && !danger.includes(s.id) ? "default" : "outline"}
            className={danger.includes(s.id) ? "text-destructive" : undefined}
            aria-pressed={step?.id === s.id}
            onClick={() => {
              setStep(s);
              setError(null);
            }}
          >
            {s.label}
          </Button>
        ))}
      </div>
      {step && hint?.(step.id)}
      {step && (
        <div className="space-y-2">
          <Label htmlFor="step-note" className="text-xs">
            {step.notePrompt}
          </Label>
          <Textarea
            id="step-note"
            rows={3}
            autoFocus
            value={note}
            maxLength={maxNote}
            onChange={(e) => {
              setNote(e.target.value);
              setError(null);
            }}
          />
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setStep(null)}>
              Back
            </Button>
            <Button variant={danger.includes(step.id) ? "destructive" : "default"} disabled={running} onClick={() => void go()}>
              {running && <Loader2 data-icon="inline-start" className="animate-spin" />}
              {step.label}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
