"use client";

import { useState, type ReactNode } from "react";
import { Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";

import { FIELD_LABEL } from "@/components/settings/user-management-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useSaveHubSettings } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { SECTION_SCHEMAS } from "@/lib/validation/hub-settings";
import { cn } from "@/lib/utils";
import type { HubSettings, SettingsSection } from "@/types/settings";

export interface FieldSpec {
  key: string;
  label: string;
  hint?: string;
  /** Shown after the box, e.g. "hours" or "%". */
  unit?: string;
  type?: "text" | "number";
  wide?: boolean;
}

export interface SwitchSpec {
  /** The nested object holding the switches, e.g. "modules". */
  group: string;
  key: string;
  label: string;
  hint?: string;
}

type Values = Record<string, unknown>;

const toText = (section: Values, fields: FieldSpec[]) =>
  Object.fromEntries(fields.map((f) => [f.key, section[f.key] === undefined ? "" : String(section[f.key])]));

/**
 * One settings section as a card: fields from a list, checked with the same rules as
 * the server, saved as a whole section. "Undo changes" goes back to what is saved.
 */
export function SettingsSectionForm<S extends SettingsSection>({
  section,
  saved,
  title,
  description,
  fields,
  switches = [],
  summary,
}: {
  section: S;
  saved: HubSettings[S];
  title: string;
  description: string;
  fields: FieldSpec[];
  switches?: SwitchSpec[];
  /** Live line under the fields, e.g. the weights' total. */
  summary?: (text: Record<string, string>) => ReactNode;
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
      setError({ message: err instanceof AuthApiError ? err.message : "That wasn't saved. Please try again." });
    }
  }

  return (
    <section className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(15,23,43,0.04)] dark:shadow-none">
      <header className="px-6 pt-[22px] max-[620px]:px-[18px]">
        <h2 className="text-base font-semibold text-foreground">{title}</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">{description}</p>
      </header>

      <div className="grid gap-4 px-6 pt-5 sm:grid-cols-2 max-[620px]:px-[18px]">
        {fields.map((f) => (
          <div key={f.key} className={cn("space-y-1.5", f.wide && "sm:col-span-2")}>
            <Label htmlFor={`${section}-${f.key}`} className={FIELD_LABEL}>
              {f.label}
            </Label>
            <div className="flex items-center gap-2">
              <Input
                id={`${section}-${f.key}`}
                value={text[f.key]}
                inputMode={f.type === "text" ? undefined : "decimal"}
                aria-invalid={error?.field === f.key || undefined}
                onChange={(e) => {
                  setText((t) => ({ ...t, [f.key]: e.target.value }));
                  if (!error?.field || error.field === f.key) setError(null);
                }}
              />
              {f.unit && <span className="shrink-0 text-sm text-muted-foreground">{f.unit}</span>}
            </div>
            {f.hint && <p className="text-xs text-muted-foreground">{f.hint}</p>}
          </div>
        ))}

        {switches.map((s) => (
          <Label
            key={`${s.group}.${s.key}`}
            className="flex items-start justify-between gap-3 rounded-xl border border-border p-3 font-normal"
          >
            <span>
              <span className="block text-sm font-medium text-foreground">{s.label}</span>
              {s.hint && <span className="block text-xs text-muted-foreground">{s.hint}</span>}
            </span>
            <Switch
              checked={!!(flags[s.group] as Values)[s.key]}
              onCheckedChange={(on) => setFlags((f) => ({ ...f, [s.group]: { ...(f[s.group] as Values), [s.key]: on } }))}
            />
          </Label>
        ))}
      </div>

      {summary && <div className="px-6 pt-4 max-[620px]:px-[18px]">{summary(text)}</div>}

      {error && (
        <div className="px-6 pt-4 max-[620px]:px-[18px]">
          <Alert variant="destructive">
            <AlertDescription>{error.message}</AlertDescription>
          </Alert>
        </div>
      )}

      <footer className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line-soft px-6 py-4 max-[620px]:px-[18px]">
        {dirty && <span className="mr-auto text-xs text-muted-foreground">Unsaved changes</span>}
        <Button variant="ghost" disabled={!dirty || save.isPending} onClick={reset}>
          <RotateCcw data-icon="inline-start" />
          Undo changes
        </Button>
        <Button disabled={!dirty || save.isPending} onClick={() => void submit()}>
          {save.isPending ? <Loader2 data-icon="inline-start" className="animate-spin" /> : <Save data-icon="inline-start" />}
          Save
        </Button>
      </footer>
    </section>
  );
}
