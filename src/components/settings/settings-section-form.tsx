"use client";

import { useState, type ReactNode } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSaveHubSettings } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { SECTION_SCHEMAS } from "@/lib/validation/hub-settings";
import type { HubSettings, SettingsSection } from "@/types/settings";

export interface FieldSpec {
  key: string;
  label: string;
  hint?: string;
  /** Shown after the box, e.g. "hours" or "%". */
  unit?: string;
  type?: "text" | "number";
}

export interface SwitchSpec {
  /** The nested object holding the switches, e.g. "modules". */
  group: string;
  key: string;
  label: string;
  hint?: string;
}

type Values = Record<string, unknown>;

/** "Modules" for the modules group; the group name, capitalised, otherwise. */
const switchesTitle = (switches: SwitchSpec[]) => {
  const g = switches[0].group;
  return g[0].toUpperCase() + g.slice(1);
};

const toText = (section: Values, fields: FieldSpec[]) =>
  Object.fromEntries(fields.map((f) => [f.key, section[f.key] === undefined ? "" : String(section[f.key])]));

/**
 * One settings section inside the Settings card: fields three to a row, switches in a
 * band of their own, and Save in the footer. Fields are checked with the same rules
 * as the server and saved as a whole section. "Undo changes" goes back to what is saved.
 * The heading shows only when a tab holds more than one section. With `readOnly`
 * (a director) the values show but can't be changed, and there is no Save.
 */
export function SettingsSectionForm<S extends SettingsSection>({
  section,
  saved,
  title,
  description,
  fields,
  switches = [],
  summary,
  showHeader = false,
  readOnly = false,
}: {
  section: S;
  saved: HubSettings[S];
  title: string;
  description: string;
  fields: FieldSpec[];
  switches?: SwitchSpec[];
  /** Live line under the fields, e.g. the weights' total. */
  summary?: (text: Record<string, string>) => ReactNode;
  showHeader?: boolean;
  readOnly?: boolean;
}) {
  const base = saved as Values;
  const [text, setText] = useState(() => toText(base, fields));
  const [flags, setFlags] = useState<Values>(() =>
    Object.fromEntries([...new Set(switches.map((s) => s.group))].map((g) => [g, { ...(base[g] as Values) }])),
  );
  const [error, setError] = useState<{ field?: string; message: string } | null>(null);
  const save = useSaveHubSettings();

  const build = (): Values => {
    const out: Values = { ...base, ...flags };
    for (const f of fields) {
      const raw = text[f.key].trim();
      out[f.key] = f.type === "text" ? raw : raw === "" ? Number.NaN : Number(raw.replace(/,/g, ""));
    }
    return out;
  };
  const current = build();
  const dirty = JSON.stringify(current) !== JSON.stringify(base);

  function reset() {
    setText(toText(base, fields));
    setFlags(Object.fromEntries(Object.keys(flags).map((g) => [g, { ...(base[g] as Values) }])));
    setError(null);
  }

  async function submit() {
    const check = SECTION_SCHEMAS[section].safeParse(current);
    if (!check.success) {
      const issue = check.error.issues[0];
      setError({ field: issue.path[0] as string | undefined, message: issue.message });
      return;
    }
    try {
      await save.mutateAsync({ [section]: check.data } as Partial<HubSettings>);
      setError(null);
      toast.success(`${title} saved`);
    } catch (err) {
      setError({ message: explainSaveError(err) });
    }
  }

  return (
    <section aria-label={title}>
      {showHeader && (
        <header className="px-6 pt-6 max-[620px]:px-[18px]">
          <h2 className="text-base font-semibold text-foreground">{title}</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>
        </header>
      )}

      <div className="grid gap-x-6 gap-y-5 px-6 pt-6 pb-6 sm:grid-cols-2 lg:grid-cols-3 max-[620px]:px-[18px]">
        {fields.map((f) => (
          <div key={f.key} className="space-y-2">
            <Label htmlFor={`${section}-${f.key}`} className="text-sm font-medium text-foreground">
              {f.label}
              {f.unit && <span className="font-normal text-muted-foreground"> ({f.unit})</span>}
            </Label>
            <Input
              id={`${section}-${f.key}`}
              className="h-11"
              value={text[f.key]}
              readOnly={readOnly}
              inputMode={f.type === "text" ? undefined : "decimal"}
              aria-invalid={error?.field === f.key || undefined}
              onChange={(e) => {
                setText((t) => ({ ...t, [f.key]: e.target.value }));
                if (!error?.field || error.field === f.key) setError(null);
              }}
            />
            {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        ))}
      </div>

      {summary && <div className="px-6 pb-6 max-[620px]:px-[18px]">{summary(text)}</div>}

      {switches.length > 0 && (
        <fieldset className="space-y-3 border-t border-border px-6 py-6 max-[620px]:px-[18px]">
          <legend className="sr-only">Switches</legend>
          <p className="text-sm font-medium text-foreground">{switchesTitle(switches)}</p>
          <div className="flex flex-wrap gap-x-8 gap-y-3">
            {switches.map((s) => (
              <Label key={`${s.group}.${s.key}`} title={s.hint} className="flex items-center gap-3 text-[15px] font-normal text-foreground">
                <Switch
                  disabled={readOnly}
                  checked={!!(flags[s.group] as Values)[s.key]}
                  onCheckedChange={(on) => setFlags((f) => ({ ...f, [s.group]: { ...(f[s.group] as Values), [s.key]: on } }))}
                />
                {s.label}
              </Label>
            ))}
          </div>
        </fieldset>
      )}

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
            <Button variant="ghost" disabled={save.isPending} onClick={reset}>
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
