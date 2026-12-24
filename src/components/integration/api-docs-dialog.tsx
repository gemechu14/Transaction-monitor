"use client";

import { useState, type FormEvent } from "react";
import { FileCode2, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
import { ReasonField } from "@/components/integration/reason-field";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useSaveApiDocs } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { HTTP_METHODS, validateApiDocs, type ApiDocsForm, type EndpointForm } from "@/lib/validation/api-docs";
import { checkReason } from "@/lib/validation/reason";
import type { CatalogApi } from "@/types/integration";

const NEW_ENDPOINT: EndpointForm = {
  method: "POST",
  path: "/",
  summary: "",
  headers: [{ name: "Content-Type", value: "application/json", required: true, description: "" }],
  requestBody: "",
  responseStatus: "200",
  responseBody: "",
};

const toForm = (api: CatalogApi): ApiDocsForm => ({
  description: api.description,
  endpoints: api.endpoints.map((e) => ({ ...e, responseStatus: String(e.responseStatus) })),
});

/** Edits why the API exists and how to call each endpoint. The manager or the API's owner. */
export function ApiDocsDialog({ api, onClose }: { api: CatalogApi; onClose: () => void }) {
  const [form, setForm] = useState<ApiDocsForm>(() => toForm(api));
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const save = useSaveApiDocs(api.id);

  const setEndpoint = (i: number, patch: Partial<EndpointForm>) => {
    setForm((f) => ({ ...f, endpoints: f.endpoints.map((e, j) => (j === i ? { ...e, ...patch } : e)) }));
    setError(null);
  };
  const setHeader = (i: number, h: number, patch: Partial<EndpointForm["headers"][number]>) =>
    setEndpoint(i, { headers: form.endpoints[i].headers.map((x, k) => (k === h ? { ...x, ...patch } : x)) });

  async function submit(event: FormEvent) {
    event.preventDefault();
    const check = validateApiDocs(form);
    if (!check.success) {
      setError(check.message);
      return;
    }
    const why = checkReason(reason);
    if ("error" in why) {
      setError(why.error);
      return;
    }
    try {
      const result = await save.mutateAsync({ ...check.data, reason: why.reason });
      if (result.pending) toast.success("Sent to the manager for approval", { description: "New endpoints save at once; edits and removals wait for the manager." });
      else toast.success(`${api.name} docs saved`);
      onClose();
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : "That wasn't saved. Please try again.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[860px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <FileCode2 className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">
              Docs for {api.name} {api.version}
            </DialogTitle>
            <DialogDescription className="text-[13px]">
              Why it exists and how to call it. Others reuse this and export it to Postman.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={submit} noValidate className="max-h-[calc(100dvh-200px)] space-y-5 overflow-y-auto px-6">
          <div className="space-y-1.5">
            <Label htmlFor="docs-description" className={FIELD_LABEL}>
              Purpose
            </Label>
            <Textarea
              id="docs-description"
              className="min-h-20"
              maxLength={2000}
              placeholder="What it does, who it is for, and anything a caller must know first."
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            />
          </div>

          {form.endpoints.map((endpoint, i) => (
            <fieldset key={i} className="space-y-3 rounded-xl border border-border p-4">
              <legend className="px-1 text-sm font-semibold text-foreground">Endpoint {i + 1}</legend>
              <div className="grid gap-3 sm:grid-cols-[120px_1fr_auto]">
                <Select
                  items={Object.fromEntries(HTTP_METHODS.map((m) => [m, m]))}
                  value={endpoint.method}
                  onValueChange={(v) => setEndpoint(i, { method: v as EndpointForm["method"] })}
                >
                  <SelectTrigger aria-label="Method" className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {HTTP_METHODS.map((m) => (
                      <SelectItem key={m} value={m}>
                        {m}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  aria-label="Path under the API"
                  className="font-mono"
                  placeholder="/balance/{accountNumber}"
                  value={endpoint.path}
                  onChange={(e) => setEndpoint(i, { path: e.target.value })}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove endpoint ${i + 1}`}
                  onClick={() => setForm((f) => ({ ...f, endpoints: f.endpoints.filter((_, j) => j !== i) }))}
                >
                  <Trash2 />
                </Button>
              </div>
              <Input
                aria-label="What it does"
                placeholder="What it does, e.g. Balance of one account"
                value={endpoint.summary}
                onChange={(e) => setEndpoint(i, { summary: e.target.value })}
              />

              <div className="space-y-2">
                <p className={FIELD_LABEL}>Headers</p>
                {endpoint.headers.map((h, k) => (
                  <div key={k} className="grid items-center gap-2 sm:grid-cols-[1fr_1fr_1.3fr_auto_auto]">
                    <Input aria-label="Header name" className="font-mono" placeholder="X-Channel-Id" value={h.name} onChange={(e) => setHeader(i, k, { name: e.target.value })} />
                    <Input aria-label="Example value" className="font-mono" placeholder="Example value" value={h.value} onChange={(e) => setHeader(i, k, { value: e.target.value })} />
                    <Input aria-label="About this header" placeholder="About it" value={h.description} onChange={(e) => setHeader(i, k, { description: e.target.value })} />
                    <Label className="flex items-center gap-2 text-sm font-normal">
                      <Checkbox checked={h.required} onCheckedChange={(on) => setHeader(i, k, { required: !!on })} />
                      Required
                    </Label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      aria-label={`Remove header ${h.name || k + 1}`}
                      onClick={() => setEndpoint(i, { headers: endpoint.headers.filter((_, j) => j !== k) })}
                    >
                      <Trash2 />
                    </Button>
                  </div>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEndpoint(i, { headers: [...endpoint.headers, { name: "", value: "", required: true, description: "" }] })}
                >
                  <Plus data-icon="inline-start" />
                  Add header
                </Button>
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor={`docs-req-${i}`} className={FIELD_LABEL}>
                    Request body example
                  </Label>
                  <Textarea
                    id={`docs-req-${i}`}
                    className="min-h-36 font-mono text-[12.5px]"
                    placeholder={'{ "accountNumber": "1000123456789" }'}
                    value={endpoint.requestBody}
                    onChange={(e) => setEndpoint(i, { requestBody: e.target.value })}
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <Label htmlFor={`docs-res-${i}`} className={FIELD_LABEL}>
                      Response body example
                    </Label>
                    <Input
                      aria-label="Response status"
                      inputMode="numeric"
                      className="h-7 w-20 text-center font-mono text-xs"
                      value={endpoint.responseStatus}
                      onChange={(e) => setEndpoint(i, { responseStatus: e.target.value })}
                    />
                  </div>
                  <Textarea
                    id={`docs-res-${i}`}
                    className="min-h-36 font-mono text-[12.5px]"
                    placeholder={'{ "balance": 1200.50, "currency": "ETB" }'}
                    value={endpoint.responseBody}
                    onChange={(e) => setEndpoint(i, { responseBody: e.target.value })}
                  />
                </div>
              </div>
            </fieldset>
          ))}

          <Button type="button" variant="outline" onClick={() => setForm((f) => ({ ...f, endpoints: [...f.endpoints, { ...NEW_ENDPOINT, headers: [...NEW_ENDPOINT.headers] }] }))}>
            <Plus data-icon="inline-start" />
            Add endpoint
          </Button>

          <ReasonField
            value={reason}
            onChange={(v) => {
              setReason(v);
              setError(null);
            }}
          />
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="sticky bottom-0 -mx-6 mt-2 border-t border-border bg-popover px-6 py-4">
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={save.isPending}>
              {save.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Save docs
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
