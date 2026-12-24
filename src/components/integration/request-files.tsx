"use client";

import { useRef, useState, type DragEvent } from "react";
import { Download, FileCode2, FileImage, FileSpreadsheet, FileText, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";

import { DetailSection } from "@/components/shared/detail-sheet";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useDeleteRequestFile, useUploadRequestFile } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { requestFileUrl } from "@/lib/api/integration";
import { cn } from "@/lib/utils";
import { FILE_EXTENSIONS, validateRequestFile } from "@/lib/validation/request-file";
import type { FileKind, RequestDetailResponse, RequestFile } from "@/types/integration";

export const FILE_KIND_LABELS: Record<FileKind, string> = {
  PROPOSAL: "Proposal",
  REQUIREMENTS: "Requirements",
  SYSTEM_FLOW: "System flow",
  API_DOCS: "API documents",
  OTHER: "Other",
};

const date = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Africa/Addis_Ababa" });

function FileIcon({ name }: { name: string }) {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (["png", "jpg", "jpeg"].includes(ext)) return <FileImage className="size-4" />;
  if (["xls", "xlsx", "csv"].includes(ext)) return <FileSpreadsheet className="size-4" />;
  if (["json", "yaml", "yml", "xml", "wsdl", "drawio"].includes(ext)) return <FileCode2 className="size-4" />;
  return <FileText className="size-4" />;
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Proposals, requirements, system flows and API documents for a request. Optional, added any time. */
export function RequestFiles({ detail }: { detail: RequestDetailResponse }) {
  const { request, files, canAttach } = detail;
  if (!files.length && !canAttach) return null;
  return (
    <DetailSection title={`Files${files.length ? ` (${files.length})` : ""}`}>
      {files.length > 0 && (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {files.map((f) => (
            <FileRow key={f.id} requestId={request.id} file={f} />
          ))}
        </ul>
      )}
      {canAttach && <Uploader requestId={request.id} />}
    </DetailSection>
  );
}

function FileRow({ requestId, file }: { requestId: string; file: RequestFile }) {
  const remove = useDeleteRequestFile(requestId);
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="flex items-center gap-3 px-3 py-2.5">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
        <FileIcon name={file.name} />
      </span>
      <div className="min-w-0 flex-1">
        <a
          href={requestFileUrl(requestId, file.id)}
          download={file.name}
          className="block truncate text-sm font-medium text-foreground hover:text-primary hover:underline"
        >
          {file.name}
        </a>
        <p className="truncate text-xs text-muted-foreground">
          {FILE_KIND_LABELS[file.kind]} · {formatSize(file.size)} · {file.by.name}, {date.format(new Date(file.at))}
        </p>
      </div>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Download ${file.name}`}
        nativeButton={false}
        render={<a href={requestFileUrl(requestId, file.id)} download={file.name} />}
      >
        <Download />
      </Button>
      {file.canRemove &&
        (confirming ? (
          <div className="flex gap-1">
            <Button
              variant="destructive"
              size="sm"
              disabled={remove.isPending}
              onClick={() =>
                remove.mutate(file.id, {
                  onSuccess: () => toast.success(`${file.name} removed`),
                  onError: (err) => toast.error(err instanceof AuthApiError ? err.message : "That didn't remove. Please try again."),
                  onSettled: () => setConfirming(false),
                })
              }
            >
              {remove.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
              Remove
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setConfirming(false)}>
              Keep
            </Button>
          </div>
        ) : (
          <Button variant="ghost" size="icon-sm" aria-label={`Remove ${file.name}`} onClick={() => setConfirming(true)}>
            <Trash2 />
          </Button>
        ))}
    </li>
  );
}

function Uploader({ requestId }: { requestId: string }) {
  const upload = useUploadRequestFile(requestId);
  const input = useRef<HTMLInputElement>(null);
  const [kind, setKind] = useState<FileKind>("REQUIREMENTS");
  const [over, setOver] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function send(file: File | null) {
    const check = validateRequestFile({ kind, file });
    if ("error" in check) return setError(check.error);
    setError(null);
    upload.mutate(check, {
      onSuccess: () => toast.success(`${check.file.name} attached`),
      onError: (err) => setError(err instanceof AuthApiError ? err.message : "That didn't upload. Please try again."),
    });
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    send(e.dataTransfer.files[0] ?? null);
  }

  return (
    <div className="space-y-2">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={drop}
        className={cn(
          "flex flex-col gap-3 rounded-xl border border-dashed px-4 py-3 transition-colors sm:flex-row sm:items-center",
          over ? "border-primary bg-primary-soft/40" : "border-border",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <Upload className="size-4 shrink-0 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">
            Drop a file here, or choose one. PDF, Office, images, OpenAPI or WSDL, up to 10 MB.
          </p>
        </div>
        <div className="flex gap-2">
          <Select items={FILE_KIND_LABELS} value={kind} onValueChange={(v) => v && setKind(v as FileKind)}>
            <SelectTrigger aria-label="What the file is" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {(Object.keys(FILE_KIND_LABELS) as FileKind[]).map((k) => (
                <SelectItem key={k} value={k}>
                  {FILE_KIND_LABELS[k]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" disabled={upload.isPending} onClick={() => input.current?.click()}>
            {upload.isPending ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Upload data-icon="inline-start" />}
            Choose file
          </Button>
        </div>
        <input
          ref={input}
          type="file"
          hidden
          accept={FILE_EXTENSIONS.map((e) => `.${e}`).join(",")}
          onChange={(e) => {
            send(e.target.files?.[0] ?? null);
            e.target.value = "";
          }}
        />
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
