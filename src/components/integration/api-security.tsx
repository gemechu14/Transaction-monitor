"use client";

import { useState, type KeyboardEvent } from "react";
import { Plus, X } from "lucide-react";

import { FIELD_LABEL } from "@/components/settings/user-management-card";
import { DetailFields } from "@/components/shared/detail-sheet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SearchableMultiSelect } from "@/components/ui/searchable-multi-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { REQUIRED_SECURITY_FIELDS, SECURITY_FIELDS, type RegistryChoices } from "@/config/api-registry";
import { useRegistryChoices } from "@/hooks";
import type { SecurityValues } from "@/lib/validation/api-catalog";
import type { CatalogApi } from "@/types/integration";

type ChoiceField = Exclude<keyof SecurityValues, "connectedSystems" | "businessOwner">;

/** The security register as the form edits it: empty strings for empty choices. */
export function securityValues(api: CatalogApi | null): SecurityValues {
  return {
    businessOwner: api?.businessOwner ?? "",
    hostingEnvironment: api?.hostingEnvironment ?? "",
    accessClassification: api?.accessClassification ?? "",
    dataClassification: api?.dataClassification ?? "",
    connectedSystems: api?.connectedSystems ?? [],
    operationalStatus: api?.operationalStatus ?? "",
  };
}

/** Settings' list, plus the saved value when the manager has since taken it off, so it still shows. */
const withCurrent = (list: readonly string[], current: string | readonly string[]) => [
  ...new Set([...list, ...(typeof current === "string" ? (current ? [current] : []) : current)]),
];

const listFor = (choices: RegistryChoices, key: keyof SecurityValues) =>
  choices[SECURITY_FIELDS.find((f) => f.key === key)!.list];

/**
 * The security team's register: Business Owner, hosting, access and data classification,
 * connected systems and operational status. Choices come from Settings › API registry.
 * `required` puts the red stars on the ones a new API needs.
 */
export function SecurityFields({
  values,
  onChange,
  invalid,
  required = false,
}: {
  values: SecurityValues;
  onChange: <K extends keyof SecurityValues>(field: K, value: SecurityValues[K]) => void;
  invalid?: (field: keyof SecurityValues) => true | undefined;
  required?: boolean;
}) {
  const choices = useRegistryChoices();
  const [otherSystem, setOtherSystem] = useState("");

  const isRequired = (field: keyof SecurityValues) => required && REQUIRED_SECURITY_FIELDS.includes(field);
  const label = (field: keyof SecurityValues) => {
    const spec = SECURITY_FIELDS.find((f) => f.key === field)!;
    return (
      <Label htmlFor={`api-${field}`} className={FIELD_LABEL} required={isRequired(field)}>
        {spec.label}
      </Label>
    );
  };

  const choice = (field: ChoiceField) => {
    const items = withCurrent(listFor(choices, field), values[field] ?? "");
    return (
      <div className="space-y-1.5" key={field}>
        {label(field)}
        <Select
          items={Object.fromEntries(items.map((c) => [c, c]))}
          value={values[field] || null}
          onValueChange={(v) => onChange(field, (v as string | null) ?? "")}
        >
          <SelectTrigger id={`api-${field}`} className="w-full" aria-invalid={invalid?.(field)}>
            <SelectValue placeholder="Choose…" />
          </SelectTrigger>
          <SelectContent>
            {!isRequired(field) && values[field] && <SelectItem value={null}>Not set</SelectItem>}
            {items.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    );
  };

  const systems = values.connectedSystems;
  function addOther() {
    const name = otherSystem.trim();
    if (!name) return;
    if (!systems.some((s) => s.toLowerCase() === name.toLowerCase())) onChange("connectedSystems", [...systems, name]);
    setOtherSystem("");
  }
  const onOtherKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addOther();
    }
  };
  const listed = new Set(choices.connectedSystems.map((s) => s.toLowerCase()));
  const others = systems.filter((s) => !listed.has(s.toLowerCase()));

  return (
    <>
      <div className="space-y-1.5">
        {label("businessOwner")}
        <Input
          id="api-businessOwner"
          list="api-businessOwners"
          placeholder="Department, unit or person"
          aria-invalid={invalid?.("businessOwner")}
          value={values.businessOwner ?? ""}
          onChange={(e) => onChange("businessOwner", e.target.value)}
        />
        <datalist id="api-businessOwners">
          {choices.businessOwners.map((o) => (
            <option key={o} value={o} />
          ))}
        </datalist>
      </div>
      {choice("operationalStatus")}
      {choice("hostingEnvironment")}
      {choice("accessClassification")}
      {choice("dataClassification")}

      <div className="space-y-1.5 sm:col-span-2">
        {label("connectedSystems")}
        <p className="text-xs text-muted-foreground">Systems and outside providers this API calls, e.g. T24, IPS</p>
        <SearchableMultiSelect
          id="api-connectedSystems"
          aria-label="Integration details"
          items={withCurrent(choices.connectedSystems, systems)}
          value={systems}
          onValueChange={(v) => onChange("connectedSystems", v)}
          getLabel={(s) => s}
          placeholder="Choose the systems it calls"
          searchPlaceholder="Search systems…"
          emptyMessage="Not listed: add it below"
          className={invalid?.("connectedSystems") ? "border-destructive" : undefined}
        />
        <div className="flex gap-2">
          <Input
            aria-label="Another system"
            placeholder="Not in the list? Type it and press Enter"
            value={otherSystem}
            onChange={(e) => setOtherSystem(e.target.value)}
            onKeyDown={onOtherKey}
          />
          <Button type="button" variant="outline" disabled={!otherSystem.trim()} onClick={addOther}>
            <Plus data-icon="inline-start" />
            Add
          </Button>
        </div>
        {others.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {others.map((s) => (
              <span key={s} className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-0.5 text-xs text-foreground">
                {s}
                <button
                  type="button"
                  aria-label={`Remove ${s}`}
                  className="text-muted-foreground hover:text-foreground"
                  onClick={() => onChange("connectedSystems", systems.filter((x) => x !== s))}
                >
                  <X className="size-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>
    </>
  );
}

/** The register on the API page; "Not set" for APIs added before it existed. */
export function SecuritySummary({ api }: { api: CatalogApi }) {
  return (
    <DetailFields
      fields={[
        { label: "Business Owner", value: api.businessOwner, wide: true },
        { label: "Operational status", value: api.operationalStatus },
        { label: "Hosting environment", value: api.hostingEnvironment },
        { label: "Access classification", value: api.accessClassification },
        { label: "Data classification", value: api.dataClassification },
        { label: "Integration details", value: api.connectedSystems?.length ? api.connectedSystems.join(", ") : null, wide: true },
      ]}
    />
  );
}

/** Whether anything in the security register is filled in. */
export const hasSecurity = (api: CatalogApi) =>
  !!(
    api.businessOwner ||
    api.hostingEnvironment ||
    api.accessClassification ||
    api.dataClassification ||
    api.operationalStatus ||
    api.connectedSystems?.length
  );
