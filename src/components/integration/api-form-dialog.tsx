"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { toast } from "sonner";
import { Blocks, ChevronDown, Loader2 } from "lucide-react";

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
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { SearchableMultiSelect } from "@/components/ui/searchable-multi-select";
import { hasRegister, RegisterFields, registerValues } from "@/components/integration/api-register";
import { SecurityFields, securityValues } from "@/components/integration/api-security";
import { ReasonField } from "@/components/integration/reason-field";
import { API_ENVIRONMENTS, API_SECURITY_LABELS, API_SECURITY_STAGES, API_STAGES, isLiveApi } from "@/config/api-stages";
import { REPORTED_SOURCES } from "@/config/wso2-sources";
import { useSaveApi } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { sourceLabel } from "@/lib/source-label";
import { securityProblem, validateApiForm, type ApiFormValues } from "@/lib/validation/api-catalog";
import { checkReason } from "@/lib/validation/reason";
import type { CatalogApi, TeamMember } from "@/types/integration";

const NO_OWNER = "none";

/** Fields the form can't save without; they get a red star. */
const REQUIRED = new Set<keyof ApiFormValues>(["name", "version", "context", "domain", "securityStage", "stage", "environment"]);

function initialValues(api: CatalogApi | null): ApiFormValues {
  return api
    ? {
        name: api.name,
        version: api.version,
        context: api.context,
        domain: api.domain,
        company: api.company ?? "",
        securityStage: api.securityStage,
        stage: api.stage,
        environment: api.environment,
        description: api.description,
        ownerId: api.ownerId,
        consumers: api.consumers,
        docUrl: api.docUrl ?? "",
        ...registerValues(api),
        ...securityValues(api),
      }
    : {
        name: "",
        version: "v1.0",
        context: "/",
        domain: "",
        company: "",
        securityStage: "NOT_NEEDED",
        stage: "Requested",
        environment: "Test",
        description: "",
        ownerId: null,
        consumers: [],
        docUrl: "",
        ...registerValues(null),
        ...securityValues(null),
      };
}

const NO_PROJECT = "none";

/**
 * Adds an API (`api` null) or edits one. The manager picks the owner; a member's APIs are
 * theirs, can go under one of their projects, and their edits wait for the manager's
 * approval. Mount it fresh for each open.
 */
export function ApiFormDialog({
  api,
  members,
  domains,
  ownOnly = false,
  projects = [],
  onClose,
  onSaved,
}: {
  api: CatalogApi | null;
  members: TeamMember[];
  domains: string[];
  /** A member: the owner is themselves and edits need approval. */
  ownOnly?: boolean;
  /** Projects a new API can go under. */
  projects?: { id: string; title: string }[];
  onClose: () => void;
  onSaved: (api: CatalogApi) => void;
}) {
  const [projectId, setProjectId] = useState<string>(NO_PROJECT);
  const [values, setValues] = useState<ApiFormValues>(() => initialValues(api));
  const [error, setError] = useState<{ field?: keyof ApiFormValues; message: string } | null>(null);
  const save = useSaveApi();
  const [reason, setReason] = useState("");
  // The register is optional: folded away on a new API, open when the API already has some.
  const [moreOpen, setMoreOpen] = useState(() => hasRegister(api));
  // Apps already linked keep showing even if WSO2 stops reporting them.
  const sources = [...new Set([...REPORTED_SOURCES, ...values.consumers])];

  const set = <K extends keyof ApiFormValues>(field: K, value: ApiFormValues[K]) => {
    setValues((v) => ({ ...v, [field]: value }));
    if (error?.field === field || !error?.field) setError(null);
  };

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    // A new API needs its description, owner and classifications; edits to older APIs don't.
    const missing = api ? null : securityProblem(values);
    if (missing) {
      setError(missing);
      return;
    }
    const check = validateApiForm(values);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      if (["itsmTicket", "vpnDetails", "contractExpiry", "nextReview"].includes(check.field)) setMoreOpen(true);
      return;
    }
    // An edit says why; adding a new API doesn't need to.
    const why = api ? checkReason(reason) : { reason: undefined };
    if ("error" in why) {
      setError({ message: why.error });
      return;
    }
    try {
      const result = await save.mutateAsync({
        id: api?.id,
        payload: check.data,
        reason: why.reason,
        requestId: projectId === NO_PROJECT ? null : projectId,
      });
      if (result.pending) {
        toast.success("Sent to the manager for approval", { description: "The API stays as it is until they approve." });
        onClose();
        return;
      }
      onSaved(result.api);
    } catch (err) {
      setError({ message: explainSaveError(err) });
    }
  }

  const field = (key: keyof ApiFormValues, label: string, control: ReactNode, className?: string) => (
    <div className={className ?? "space-y-1.5"}>
      <Label htmlFor={`api-${key}`} className={FIELD_LABEL} required={REQUIRED.has(key) || (!api && key === "description")}>
        {label}
      </Label>
      {control}
    </div>
  );
  const invalid = (key: keyof ApiFormValues) => error?.field === key || undefined;

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[640px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <Blocks className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">{api ? `Edit ${api.name}` : "Add API"}</DialogTitle>
            <DialogDescription className="text-[13px]">
              {api
                ? ownOnly && isLiveApi(api.stage)
                  ? "This API is live, so your changes go to the manager for approval. It stays as it is until then."
                  : ownOnly
                    ? "It is still in development, so your changes show straight away. Moving it to production needs the manager's approval."
                    : "Changes show in the catalog straight away."
                : ownOnly
                  ? "Add an API you own. It shows in the catalog straight away."
                  : "Add an API the team owns, from request to retirement."}
            </DialogDescription>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid max-h-[calc(100dvh-160px)] gap-4 overflow-y-auto px-6 sm:grid-cols-2"
        >
          {field(
            "name",
            "Name",
            <Input id="api-name" autoFocus aria-invalid={invalid("name")} value={values.name} onChange={(e) => set("name", e.target.value)} />,
          )}
          {field(
            "version",
            "Version",
            <Input id="api-version" aria-invalid={invalid("version")} value={values.version} onChange={(e) => set("version", e.target.value)} />,
          )}
          {field(
            "context",
            "Path",
            <Input
              id="api-context"
              className="font-mono"
              aria-invalid={invalid("context")}
              value={values.context}
              onChange={(e) => set("context", e.target.value)}
            />,
          )}
          {field(
            "domain",
            "Domain",
            <>
              <Input
                id="api-domain"
                list="api-domains"
                placeholder="e.g. Payments"
                aria-invalid={invalid("domain")}
                value={values.domain}
                onChange={(e) => set("domain", e.target.value)}
              />
              <datalist id="api-domains">
                {domains.map((d) => (
                  <option key={d} value={d} />
                ))}
              </datalist>
            </>,
          )}
          {field(
            "company",
            "Company",
            <Input
              id="api-company"
              placeholder="Leave empty for an internal API"
              aria-invalid={invalid("company")}
              value={values.company ?? ""}
              onChange={(e) => set("company", e.target.value)}
            />,
          )}
          {field(
            "securityStage",
            "Security stage",
            <Select
              items={API_SECURITY_LABELS}
              value={values.securityStage}
              onValueChange={(v) => set("securityStage", v as ApiFormValues["securityStage"])}
            >
              <SelectTrigger id="api-securityStage" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {API_SECURITY_STAGES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {API_SECURITY_LABELS[s]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {field(
            "stage",
            "Stage",
            <Select
              items={Object.fromEntries(API_STAGES.map((s) => [s, s]))}
              value={values.stage}
              onValueChange={(v) => set("stage", v as ApiFormValues["stage"])}
            >
              <SelectTrigger id="api-stage" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {API_STAGES.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {field(
            "environment",
            "Environment",
            <Select
              items={Object.fromEntries(API_ENVIRONMENTS.map((e) => [e, e]))}
              value={values.environment}
              onValueChange={(v) => set("environment", v as ApiFormValues["environment"])}
            >
              <SelectTrigger id="api-environment" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {API_ENVIRONMENTS.map((e) => (
                  <SelectItem key={e} value={e}>
                    {e}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>,
          )}
          {!ownOnly &&
            field(
              "ownerId",
              "Owner",
              <Select
                items={{ [NO_OWNER]: "No owner yet", ...Object.fromEntries(members.map((m) => [m.id, m.name])) }}
                value={values.ownerId ?? NO_OWNER}
                onValueChange={(v) => set("ownerId", v === NO_OWNER ? null : (v as string))}
              >
                <SelectTrigger id="api-ownerId" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_OWNER}>No owner yet</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.id} value={m.id}>
                      {m.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>,
            )}

          {!api && projects.length > 0 && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="api-project" className={FIELD_LABEL}>
                Project
              </Label>
              <Select
                items={{ [NO_PROJECT]: "Not under a project", ...Object.fromEntries(projects.map((p) => [p.id, p.title])) }}
                value={projectId}
                onValueChange={(v) => setProjectId((v as string) ?? NO_PROJECT)}
              >
                <SelectTrigger id="api-project" className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_PROJECT}>Not under a project</SelectItem>
                  {projects.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          {field(
            "docUrl",
            "Documentation link",
            <Input
              id="api-docUrl"
              type="url"
              placeholder="https://"
              aria-invalid={invalid("docUrl")}
              value={values.docUrl ?? ""}
              onChange={(e) => set("docUrl", e.target.value)}
            />,
          )}
          {field(
            "description",
            "Description",
            <Textarea
              id="api-description"
              className="min-h-20"
              placeholder="What it is for: the business need it serves and what it does"
              aria-invalid={invalid("description")}
              value={values.description}
              onChange={(e) => set("description", e.target.value)}
            />,
            "space-y-1.5 sm:col-span-2",
          )}

          {field(
            "consumers",
            "Channels using it",
            <SearchableMultiSelect
              id="api-consumers"
              aria-label="Channels using it"
              items={sources}
              value={values.consumers}
              onValueChange={(v) => set("consumers", v)}
              getLabel={sourceLabel}
              placeholder="None yet"
              searchPlaceholder="Search channels…"
              emptyMessage="No channel by that name"
            />,
            "space-y-1.5 sm:col-span-2",
          )}

          <div className="sm:col-span-2 border-t border-line-soft pt-4">
            <h3 className="text-sm font-semibold text-foreground">Security register</h3>
            <p className="text-xs text-muted-foreground">
              {api ? "Fill in what's missing; older APIs may not have it yet." : "For the security team. Fields without a star can be added later."}
            </p>
          </div>
          <SecurityFields values={values} onChange={(f, v) => set(f, v as ApiFormValues[typeof f])} invalid={(f) => invalid(f)} required={!api} />

          <div className="sm:col-span-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="-ml-2 text-primary"
              aria-expanded={moreOpen}
              onClick={() => setMoreOpen((open) => !open)}
            >
              <ChevronDown className={moreOpen ? "rotate-180 transition-transform" : "transition-transform"} data-icon="inline-start" />
              {moreOpen ? "Fewer details" : "More details"}
              <span className="font-normal text-muted-foreground">ITSM ticket, VPN, contract and review dates</span>
            </Button>
          </div>
          {moreOpen && (
            <RegisterFields
              values={values}
              onChange={(field, value) => set(field, value)}
              invalid={(field) => invalid(field)}
            />
          )}

          {api && (
            <ReasonField
              className="sm:col-span-2"
              value={reason}
              onChange={(v) => {
                setReason(v);
                if (!error?.field) setError(null);
              }}
              hint={
                ownOnly && isLiveApi(api.stage)
                  ? "The manager reads this before approving."
                  : "Kept in the API's history with the change."
              }
            />
          )}
          {error && (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 sm:col-span-2 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
              {api ? "Save API" : "Add API"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
