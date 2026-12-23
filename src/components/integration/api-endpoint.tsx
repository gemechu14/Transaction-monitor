"use client";

import { Copy } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import type { ApiEndpoint, CatalogApi, HttpMethod } from "@/types/integration";

const METHOD_STYLES: Record<HttpMethod, string> = {
  GET: "bg-status-success/10 text-status-success",
  POST: "bg-primary-soft text-primary-strong",
  PUT: "bg-status-pending/15 text-orange-strong",
  PATCH: "bg-status-pending/15 text-orange-strong",
  DELETE: "bg-destructive/10 text-destructive",
};

export function MethodBadge({ method }: { method: HttpMethod }) {
  return <Badge className={cn("font-mono text-[11px] font-bold", METHOD_STYLES[method])}>{method}</Badge>;
}

/** The full path a caller uses after the gateway address: context, version, then the endpoint. */
export const fullPath = (api: Pick<CatalogApi, "context" | "version">, endpoint: Pick<ApiEndpoint, "path">) =>
  `${api.context}/${api.version}${endpoint.path === "/" ? "" : endpoint.path}`;

async function copy(text: string, what: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success(`${what} copied`);
  } catch {
    toast.error(`Couldn't copy the ${what.toLowerCase()}`);
  }
}

/** Pretty-prints JSON; anything else is shown as written. */
function pretty(text: string) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}

function CodeBlock({ title, text }: { title: string; text: string }) {
  const shown = pretty(text);
  return (
    <div className="min-w-0 space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</p>
        <Button variant="ghost" size="icon-sm" aria-label={`Copy ${title.toLowerCase()}`} onClick={() => void copy(shown, title)}>
          <Copy />
        </Button>
      </div>
      <pre className="max-h-80 overflow-auto rounded-xl border border-border bg-muted/50 p-3 font-mono text-[12.5px] leading-relaxed text-foreground">
        {shown}
      </pre>
    </div>
  );
}

/** One endpoint: method and path, what it does, its headers, and example bodies to copy. */
export function EndpointCard({ api, endpoint }: { api: CatalogApi; endpoint: ApiEndpoint }) {
  const path = fullPath(api, endpoint);
  return (
    <article className="space-y-4 rounded-2xl border border-border bg-card p-5">
      <header className="space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <MethodBadge method={endpoint.method} />
          <code className="font-mono text-sm font-semibold break-all text-foreground">{path}</code>
          <Button variant="ghost" size="icon-sm" aria-label="Copy path" onClick={() => void copy(path, "Path")}>
            <Copy />
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{endpoint.summary}</p>
      </header>

      {endpoint.headers.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">Headers</p>
          <div className="rounded-xl border border-border">
            <Table aria-label={`Headers for ${endpoint.method} ${endpoint.path}`}>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead>Name</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Required</TableHead>
                  <TableHead>About</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {endpoint.headers.map((h) => (
                  <TableRow key={h.name}>
                    <TableCell className="font-mono text-[13px] font-medium">{h.name}</TableCell>
                    <TableCell className="font-mono text-[13px] text-muted-foreground">{h.value || "–"}</TableCell>
                    <TableCell>{h.required ? <Badge variant="info">Required</Badge> : <span className="text-muted-foreground">Optional</span>}</TableCell>
                    <TableCell className="whitespace-normal text-muted-foreground">{h.description || "–"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      {(endpoint.requestBody || endpoint.responseBody) && (
        <div className="grid gap-4 lg:grid-cols-2">
          {endpoint.requestBody ? <CodeBlock title="Request body" text={endpoint.requestBody} /> : <div />}
          {endpoint.responseBody && <CodeBlock title={`Response ${endpoint.responseStatus}`} text={endpoint.responseBody} />}
        </div>
      )}
    </article>
  );
}
