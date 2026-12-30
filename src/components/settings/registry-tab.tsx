"use client";

import { useState } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { SECURITY_FIELDS, type RegistryChoices } from "@/config/api-registry";
import { useSaveHubSettings } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { registrySchema } from "@/lib/validation/hub-settings";

type ListKey = keyof RegistryChoices;

const toText = (saved: RegistryChoices) =>
  Object.fromEntries(SECURITY_FIELDS.map((f) => [f.list, saved[f.list].join("\n")])) as Record<ListKey, string>;

const toLists = (text: Record<ListKey, string>) =>
  Object.fromEntries(
    SECURITY_FIELDS.map((f) => [
      f.list,
      text[f.list]
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean),
    ]),
  ) as RegistryChoices;

/**
 * The choices on the API form's security register, one per line. Changing a list doesn't
 * change APIs that already use a removed choice; they keep showing it.
 */
export function RegistrySection({ saved, readOnly }: { saved: RegistryChoices; readOnly: boolean }) {
  const [text, setText] = useState(() => toText(saved));
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const save = useSaveHubSettings();
  const lists = toLists(text);
  const dirty = JSON.stringify(lists) !== JSON.stringify(saved);

  async function submit() {
    const check = registrySchema.safeParse(lists);
    if (!check.success) {
      const issue = check.error.issues[0];
      setError({ field: issue.path[0] as string | undefined, message: issue.message });
      return;
    }
    try {
      await save.mutateAsync({ registry: check.data });
      setError(null);
      toast.success("API registry choices saved");
    } catch (err) {
      setError({ message: explainSaveError(err) });
    }
  }

  return (
    <section aria-label="API registry">
      <header className="px-6 pt-6 max-[620px]:px-[18px]">
        <h2 className="text-base font-semibold text-foreground">API registry</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          The choices on the security register when adding an API. One choice per line, in the order they should show.
          Business Owner also takes a typed name, and Integration details takes systems not listed.
        </p>
      </header>

      <div className="grid gap-x-6 gap-y-5 px-6 pt-6 pb-6 sm:grid-cols-2 lg:grid-cols-3 max-[620px]:px-[18px]">
        {SECURITY_FIELDS.map((f) => (
          <div key={f.list} className="space-y-2">
            <Label htmlFor={`registry-${f.list}`} className="text-sm font-medium text-foreground">
              {f.label}
              <span className="font-normal text-muted-foreground"> ({lists[f.list].length})</span>
            </Label>
            <Textarea
              id={`registry-${f.list}`}
              className="min-h-36 text-sm"
              readOnly={readOnly}
              aria-invalid={error?.field === f.list || undefined}
              value={text[f.list]}
              onChange={(e) => {
                setText((t) => ({ ...t, [f.list]: e.target.value }));
                if (!error?.field || error.field === f.list) setError(null);
              }}
            />
            {"hint" in f && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        ))}
      </div>

      {error && (
        <div className="px-6 pb-6 max-[620px]:px-[18px]">
          <Alert variant="destructive">
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        </div>
      )}

      {!readOnly && (
        <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-border bg-muted/40 px-6 py-4 max-[620px]:px-[18px]">
          {dirty && <span className="mr-auto text-xs text-muted-foreground">Unsaved changes</span>}
          {dirty && (
            <Button
              variant="ghost"
              disabled={save.isPending}
              onClick={() => {
                setText(toText(saved));
                setError(null);
              }}
            >
              <RotateCcw data-icon="inline-start" />
              Undo changes
            </Button>
          )}
          <Button size="lg" disabled={!dirty || save.isPending} onClick={() => void submit()}>
            {save.isPending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Save data-icon="inline-start" />}
            Save
          </Button>
        </footer>
      )}
    </section>
  );
}
