"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { ClipboardList, Loader2, Search } from "lucide-react";
import { toast } from "sonner";

import { ApiStageBadge } from "@/components/integration/api-stage-badge";
import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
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
import { Label, RequiredMark } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { isApiRequestType, REQUEST_TYPE_LABELS, REQUEST_TYPES } from "@/config/request-stages";
import { REPORTED_SOURCES } from "@/config/wso2-sources";
import { useApiCatalog, useCreateRequest, useRequest, useUpdateRequest } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { toISODate } from "@/lib/date";
import { sourceLabel } from "@/lib/source-label";
import { validateNewRequest, type NewRequestForm } from "@/lib/validation/requests";
import type { IntegrationRequestDetail, RequesterKind, RequestType } from "@/types/integration";

const NO_APP = "none";
const NO_API = "none";

/** Words in the title worth matching against the catalog. */
const keywords = (title: string) =>
  title
    .toLowerCase()
    .split(/\W+/)
    .filter((w) => w.length > 3);

/**
 * Submits a request. For API requests it first suggests catalog APIs that may already cover it.
 * With `editing`, the manager changes what was asked instead: same fields, but the type and the
 * APIs stay as they are (APIs are linked on the request itself).
 */
export function NewRequestDialog({
  editing,
  onClose,
  onCreated,
}: {
  editing?: IntegrationRequestDetail;
  onClose: () => void;
  onCreated: (id: string) => void;
}) {
  const today = toISODate(new Date());
  const [form, setForm] = useState<NewRequestForm>({
    type: editing?.type ?? "SUPPORT",
    title: editing?.title ?? "",
    reason: editing?.reason ?? "",
    requesterKind: editing?.requesterKind ?? "INTERNAL",
    requesterOrg: editing?.requesterOrg ?? "",
    source: editing?.source ?? "",
    apiId: editing?.apis[0]?.id ?? "",
    neededBy: editing?.neededBy ?? "",
    expectedVolume: editing?.expectedVolume == null ? "" : String(editing.expectedVolume),
    expectedValue: editing?.expectedValue == null ? "" : String(editing.expectedValue),
    // A needed-by date that has already passed may stay when editing; a new one can't be in the past.
    today: editing?.neededBy && editing.neededBy < today ? editing.neededBy : today,
  });
  const [error, setError] = useState<{ field?: keyof NewRequestForm; message: string } | null>(null);
  const create = useCreateRequest();
  const update = useUpdateRequest();
  const saving = create.isPending || update.isPending;
  const isApi = isApiRequestType(form.type);
  const catalog = useApiCatalog();

  const words = isApi && !editing ? keywords(form.title) : [];
  const similar = words.length
    ? (catalog.data?.apis ?? [])
        .map((api) => ({
          api,
          hits: words.filter((w) => `${api.name} ${api.context} ${api.domain}`.toLowerCase().includes(w)).length,
        }))
        .filter((x) => x.hits > 0)
        .sort((a, b) => b.hits - a.hits)
        .slice(0, 3)
    : [];

  const set = <K extends keyof NewRequestForm>(field: K, value: NewRequestForm[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (!error?.field || error.field === field) setError(null);
  };
  const invalid = (field: keyof NewRequestForm) => error?.field === field || undefined;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateNewRequest(form);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      return;
    }
    try {
      if (editing) {
        const { title, reason, source, neededBy, expectedVolume, expectedValue, requesterKind, requesterOrg } = check.data;
        await update.mutateAsync({
          id: editing.id,
          payload: { title, reason, source, neededBy, expectedVolume, expectedValue, requesterKind, requesterOrg },
        });
        onCreated(editing.id);
      } else {
        const { id } = await create.mutateAsync(check.data);
        onCreated(id);
      }
    } catch (err) {
      setError({ message: explainSaveError(err) });
    }
  }

  // Required fields get a red star; the API details only for API requests, the API only for changes.
  const required = new Set<keyof NewRequestForm>([
    "requesterOrg",
    "title",
    "reason",
    "neededBy",
    ...(isApi ? (["source", "expectedVolume", "expectedValue"] as const) : []),
    ...(form.type === "CHANGE_API" ? (["apiId"] as const) : []),
  ]);
  const field = (id: keyof NewRequestForm, label: string, control: ReactNode, className = "space-y-1.5") => (
    <div className={className}>
      <Label htmlFor={`request-${id}`} className={FIELD_LABEL} required={required.has(id)}>
        {label}
      </Label>
      {control}
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[640px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <ClipboardList className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">{editing ? `Edit ${editing.id}` : "New request"}</DialogTitle>
            <DialogDescription className="text-[13px]">
              {editing
                ? "Change what was asked. The type and the APIs stay as they are; link APIs on the request itself."
                : isApi
                ? "Start with these few fields. Add the integration details on the request afterwards."
                : "Goes to the integration team, who review it and assign someone."}
            </DialogDescription>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid max-h-[calc(100dvh-160px)] gap-4 overflow-y-auto px-6 sm:grid-cols-2"
        >
          <fieldset className="space-y-1.5 sm:col-span-2">
            <legend className={`${FIELD_LABEL} mb-1.5 font-medium`}>What kind of request? <RequiredMark className="ml-0" /></legend>
            <ToggleGroup
              variant="outline"
              aria-label="Request type"
              value={[form.type]}
              disabled={!!editing}
              onValueChange={(value) => value[0] && set("type", value[0] as RequestType)}
              className="flex flex-wrap justify-start gap-1.5"
            >
              {REQUEST_TYPES.map((type) => (
                <ToggleGroupItem
                  key={type}
                  value={type}
                  className="rounded-full px-3.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-strong"
                >
                  {REQUEST_TYPE_LABELS[type]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
          </fieldset>

          <fieldset className="space-y-1.5">
            <legend className={`${FIELD_LABEL} mb-1.5 font-medium`}>Who is asking? <RequiredMark className="ml-0" /></legend>
            <ToggleGroup
              variant="outline"
              aria-label="Who is asking"
              value={[form.requesterKind]}
              onValueChange={(value) => value[0] && set("requesterKind", value[0] as RequesterKind)}
              className="flex flex-wrap justify-start gap-1.5"
            >
              <ToggleGroupItem
                value="INTERNAL"
                className="rounded-full px-3.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-strong"
              >
                A team in the bank
              </ToggleGroupItem>
              <ToggleGroupItem
                value="EXTERNAL"
                className="rounded-full px-3.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-strong"
              >
                An outside company
              </ToggleGroupItem>
            </ToggleGroup>
          </fieldset>
          {field(
            "requesterOrg",
            form.requesterKind === "EXTERNAL" ? "Company" : "Team",
            <Input
              id="request-requesterOrg"
              value={form.requesterOrg}
              maxLength={80}
              placeholder={form.requesterKind === "EXTERNAL" ? "Ethio telecom" : "Retail Banking"}
              aria-invalid={invalid("requesterOrg")}
              onChange={(e) => set("requesterOrg", e.target.value)}
            />,
          )}

          {field(
            "title",
            "What do you need?",
            <Input
              id="request-title"
              autoFocus
              maxLength={120}
              aria-invalid={invalid("title")}
              placeholder={isApi ? "For example: School fee partial payment" : "For example: Payments fail with code GW-429"}
              value={form.title}
              onChange={(e) => set("title", e.target.value)}
            />,
            "space-y-1.5 sm:col-span-2",
          )}

          {similar.length > 0 && (
            <div className="rounded-xl bg-primary-soft p-4 sm:col-span-2">
              <p className="flex items-center gap-2 text-sm font-semibold text-primary-strong">
                <Search className="size-4" />
                These APIs may already cover it
              </p>
              <ul className="mt-2 space-y-1.5">
                {similar.map(({ api }) => (
                  <li key={api.id} className="flex items-center gap-2 text-sm">
                    <Link
                      href={`/api-catalog/${api.id}`}
                      target="_blank"
                      className="font-medium text-primary hover:underline"
                    >
                      {api.name} {api.version}
                    </Link>
                    <ApiStageBadge stage={api.stage} />
                    <Button
                      type="button"
                      variant="link"
                      size="sm"
                      className="ml-auto h-auto p-0"
                      onClick={() =>
                        setForm((f) => (f.type === "CHANGE_API" ? { ...f, apiId: api.id } : { ...f, type: "ACCESS", apiId: api.id }))
                      }
                    >
                      {form.type === "CHANGE_API" ? "Change this one" : "Ask for access instead"}
                    </Button>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {field(
            "reason",
            isApi ? "Business reason" : "Details",
            <Textarea
              id="request-reason"
              className="min-h-24"
              maxLength={2000}
              aria-invalid={invalid("reason")}
              value={form.reason}
              onChange={(e) => set("reason", e.target.value)}
            />,
            "space-y-1.5 sm:col-span-2",
          )}

          {field(
            "source",
            isApi ? "App" : "App (if it concerns one)",
            <Select
              items={{ [NO_APP]: isApi ? "Choose an app" : "None", ...Object.fromEntries(REPORTED_SOURCES.map((s) => [s, sourceLabel(s)])) }}
              value={form.source || NO_APP}
              onValueChange={(value) => set("source", value === NO_APP ? "" : (value as string))}
            >
              <SelectTrigger id="request-source" className="w-full" aria-invalid={invalid("source")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_APP}>{isApi ? "Choose an app" : "None"}</SelectItem>
                {REPORTED_SOURCES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {sourceLabel(s)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}

          {form.type !== "NEW_API" && !editing &&
            field(
              "apiId",
              form.type === "CHANGE_API" ? "API to change" : "API (if it concerns one)",
              <Select
                items={{
                  [NO_API]: form.type === "CHANGE_API" ? "Choose an API" : "None",
                  ...Object.fromEntries((catalog.data?.apis ?? []).map((a) => [a.id, `${a.name} ${a.version}`])),
                }}
                value={form.apiId || NO_API}
                onValueChange={(value) => set("apiId", value === NO_API ? "" : (value as string))}
              >
                <SelectTrigger id="request-apiId" className="w-full" aria-invalid={invalid("apiId")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_API}>{form.type === "CHANGE_API" ? "Choose an API" : "None"}</SelectItem>
                  {(catalog.data?.apis ?? []).map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.name} {a.version}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>,
            )}

          {field(
            "neededBy",
            "Needed by",
            <Input
              id="request-neededBy"
              type="date"
              min={today}
              aria-invalid={invalid("neededBy")}
              value={form.neededBy}
              onChange={(e) => set("neededBy", e.target.value)}
            />,
          )}

          {isApi && (
            <>
              {field(
                "expectedVolume",
                "Expected transactions a month",
                <Input
                  id="request-expectedVolume"
                  inputMode="numeric"
                  placeholder="e.g. 12,000"
                  aria-invalid={invalid("expectedVolume")}
                  value={form.expectedVolume}
                  onChange={(e) => set("expectedVolume", e.target.value)}
                />,
              )}
              {field(
                "expectedValue",
                "Expected value a month (ETB)",
                <Input
                  id="request-expectedValue"
                  inputMode="decimal"
                  placeholder="e.g. 1,500,000"
                  aria-invalid={invalid("expectedValue")}
                  value={form.expectedValue}
                  onChange={(e) => set("expectedValue", e.target.value)}
                />,
              )}
            </>
          )}

          {error && (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 sm:col-span-2 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="animate-spin" data-icon="inline-start" />}
              {editing ? "Save" : "Send request"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Loads a request and opens it for editing. Closes again if it can't be edited any more. */
export function EditRequestDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const query = useRequest(id);
  const detail = query.data;
  const blocked = (!!detail && !detail.canEdit) || !!query.error;
  useEffect(() => {
    if (!blocked) return;
    toast.error(`${id} can't be edited`, { description: "Only the manager edits a request, and only before development starts." });
    onClose();
  }, [blocked, id, onClose]);
  if (!detail?.canEdit) return null;
  return (
    <NewRequestDialog
      editing={detail.request}
      onClose={onClose}
      onCreated={() => {
        toast.success(`${id} updated`);
        onClose();
      }}
    />
  );
}
