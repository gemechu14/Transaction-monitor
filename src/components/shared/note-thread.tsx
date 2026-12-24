"use client";

import { useState, type FormEvent } from "react";
import { Loader2, MessageSquare } from "lucide-react";

import { DetailSection } from "@/components/shared/detail-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { explainSaveError } from "@/lib/api/error-message";
import { formatDateTime } from "@/lib/date";

export interface Note {
  id: string;
  by: string;
  text: string;
  at: string;
}

/** Comments in a side panel, with a box to add one when `onAdd` is given. */
export function NoteThread({
  title = "Comments",
  notes,
  onAdd,
  placeholder = "Write a comment",
  empty = "No comments yet.",
}: {
  title?: string;
  notes: Note[];
  /** Resolves when saved; throws to keep the text. */
  onAdd?: (text: string) => Promise<unknown>;
  placeholder?: string;
  empty?: string;
}) {
  const [text, setText] = useState("");
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!onAdd || !text.trim()) return;
    setSaving(true);
    setFailed(null);
    try {
      await onAdd(text.trim());
      setText("");
    } catch (err) {
      setFailed(explainSaveError(err));
    } finally {
      setSaving(false);
    }
  }

  return (
    <DetailSection title={title}>
      {notes.length ? (
        <ul className="space-y-2.5">
          {notes.map((c) => (
            <li key={c.id} className="rounded-xl bg-muted px-4 py-3 text-sm">
              <p className="text-xs text-muted-foreground">
                <span className="font-semibold text-foreground">{c.by}</span>, {formatDateTime(c.at)}
              </p>
              <p className="mt-1 whitespace-pre-line">{c.text}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
      {onAdd && (
        <form onSubmit={(e) => void submit(e)} className="flex gap-2">
          <Input
            aria-label={title}
            placeholder={placeholder}
            maxLength={2000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" variant="outline" disabled={!text.trim() || saving}>
            {saving ? <Loader2 className="animate-spin" /> : <MessageSquare data-icon="inline-start" />}
            Send
          </Button>
        </form>
      )}
      {failed && <p className="text-sm text-destructive">{failed}</p>}
    </DetailSection>
  );
}

export interface ActivityLine {
  id: string;
  by: string;
  action: string;
  note: string | null;
  at: string;
}

/** Who did what and when, newest first. */
export function ActivityList({ title = "History", lines }: { title?: string; lines: ActivityLine[] }) {
  return (
    <DetailSection title={title}>
      {lines.length ? (
        <ol className="space-y-3 border-l border-border pl-4">
          {lines.map((l) => (
            <li key={l.id} className="relative text-sm">
              <span aria-hidden className="absolute top-1.5 -left-[21px] size-2 rounded-full bg-primary" />
              <p className="text-foreground">
                <span className="font-semibold">{l.by}</span> {l.action.charAt(0).toLowerCase() + l.action.slice(1)}
              </p>
              {l.note && <p className="mt-0.5 whitespace-pre-line text-muted-foreground">{l.note}</p>}
              <p className="text-xs text-muted-foreground">{formatDateTime(l.at)}</p>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-muted-foreground">Nothing yet.</p>
      )}
    </DetailSection>
  );
}
