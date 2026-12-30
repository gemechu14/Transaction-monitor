"use client";

import { useRef, useState, type DragEvent } from "react";
import { CircleAlert, CircleCheck, CircleMinus, Download, FileSpreadsheet, Loader2, Upload } from "lucide-react";
import { toast } from "sonner";

import { DialogIcon } from "@/components/settings/user-management-card";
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
import { useImportApis, useRegistryChoices } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { parseImport, type ImportItem, type ImportPreview } from "@/lib/api-import/parse";
import { readFileSheets } from "@/lib/api-import/read-file";
import { downloadTemplate } from "@/lib/api-import/template";
import { cn } from "@/lib/utils";
import { validateImportFiles } from "@/lib/validation/api-import";
import type { ApiCatalogResponse } from "@/types/integration";

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Adds many APIs from the filled-in template: choose the file, check what was read, import. */
export function ApiImportDialog({ catalog, isManager, onClose }: { catalog: ApiCatalogResponse; isManager: boolean; onClose: () => void }) {
  const registry = useRegistryChoices();
  const save = useImportApis();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [reading, setReading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [preview, setPreview] = useState<(ImportPreview & { file: string }) | null>(null);
  const [error, setError] = useState<string | null>(null);

  const ready = preview?.items.flatMap((item) => item.payload ?? []) ?? [];
  const withProblems = preview?.items.filter((item) => item.problems.length).length ?? 0;
  const existing = preview?.items.filter((item) => item.exists).length ?? 0;
  const endpoints = ready.reduce((sum, api) => sum + api.endpoints.length, 0);

  async function read(list: FileList | null) {
    if (!list?.length || reading || save.isPending) return;
    const check = validateImportFiles([...list]);
    if ("error" in check) return setError(check.error);
    setError(null);
    setReading(true);
    try {
      const sheets = (await Promise.all(check.files.map(readFileSheets))).flat();
      setPreview({ ...parseImport(sheets, catalog, { isManager }), file: check.files.map((f) => f.name).join(", ") });
    } catch {
      setPreview(null);
      setError("This file couldn't be read. Save it again as .xlsx or .csv, then choose it again.");
    } finally {
      setReading(false);
    }
  }

  async function template() {
    setDownloading(true);
    try {
      await downloadTemplate(catalog, registry);
    } catch {
      setError("The template couldn't be made. Try again.");
    } finally {
      setDownloading(false);
    }
  }

  async function submit() {
    setError(null);
    try {
      const { added, skipped } = await save.mutateAsync(ready);
      toast.success(`${count(added, "API")} imported`, {
        description: skipped ? `${count(skipped, "API")} already in the catalog, left as ${skipped === 1 ? "it was" : "they were"}.` : undefined,
      });
      onClose();
    } catch (err) {
      setError(explainSaveError(err));
    }
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    void read(e.dataTransfer.files);
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !save.isPending && onClose()}>
      <DialogContent className="max-w-[640px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <FileSpreadsheet className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Import APIs</DialogTitle>
            <DialogDescription className="text-[13px]">
              Add many APIs and their endpoints from one file.{isManager ? "" : " You will be the owner of each one."}
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="max-h-[calc(100dvh-160px)] space-y-4 overflow-y-auto px-6">
          <div className="flex flex-col gap-3 rounded-xl border border-border px-4 py-3 sm:flex-row sm:items-center">
            <p className="min-w-0 flex-1 text-sm text-muted-foreground">
              <span className="font-medium text-foreground">1. Fill in the template.</span> One row per API, then one row per endpoint.
            </p>
            <Button variant="outline" disabled={downloading} onClick={() => void template()}>
              {downloading ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Download data-icon="inline-start" />}
              Download template
            </Button>
          </div>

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
            <p className="min-w-0 flex-1 text-sm break-words text-muted-foreground">
              <span className="font-medium text-foreground">2. Choose the filled-in file.</span>{" "}
              {preview ? preview.file : "Excel, or two CSV files: APIs and Endpoints."}
            </p>
            <Button variant="outline" disabled={reading || save.isPending} onClick={() => input.current?.click()}>
              {reading ? <Loader2 className="animate-spin" data-icon="inline-start" /> : <Upload data-icon="inline-start" />}
              {preview ? "Choose again" : "Choose file"}
            </Button>
            <input
              ref={input}
              type="file"
              hidden
              multiple
              accept=".xlsx,.csv"
              aria-label="Filled-in template"
              onChange={(e) => {
                void read(e.target.files);
                e.target.value = "";
              }}
            />
          </div>

          {preview && (
            <section aria-label="What was read" className="space-y-3">
              <p role="status" className="text-sm text-foreground">
                <span className="font-semibold">{count(ready.length, "API")} ready</span> with {count(endpoints, "endpoint")}
                {withProblems > 0 && `, ${withProblems} to fix`}
                {existing > 0 && `, ${existing} already in the catalog`}
              </p>
              {preview.problems.length > 0 && (
                <Alert>
                  <AlertDescription>
                    <Lines lines={preview.problems} />
                  </AlertDescription>
                </Alert>
              )}
              {preview.items.length > 0 && (
                <ul className="divide-y divide-border rounded-xl border border-border">
                  {preview.items.map((item) => (
                    <ItemRow key={item.where} item={item} />
                  ))}
                </ul>
              )}
              {withProblems > 0 && (
                <p className="text-sm text-muted-foreground">
                  Fix these rows in the file and choose it again, or import the ready ones now. A second import skips the APIs already added.
                </p>
              )}
            </section>
          )}

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" disabled={save.isPending} />}>Cancel</DialogClose>
            <Button disabled={!ready.length || reading || save.isPending} onClick={() => void submit()}>
              {save.isPending && <Loader2 className="animate-spin" data-icon="inline-start" />}
              {ready.length ? `Import ${count(ready.length, "API")}` : "Import"}
            </Button>
          </DialogFooter>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ItemRow({ item }: { item: ImportItem }) {
  const Icon = item.exists ? CircleMinus : item.payload ? CircleCheck : CircleAlert;
  return (
    <li className="flex gap-3 px-3 py-2.5 text-sm">
      <Icon
        aria-hidden
        className={cn("mt-0.5 size-4 shrink-0", item.exists ? "text-muted-foreground" : item.payload ? "text-status-success" : "text-destructive")}
      />
      <div className="min-w-0 flex-1 space-y-1">
        <p className="break-words">
          <span className="font-medium text-foreground">{item.name}</span>{" "}
          <span className="text-muted-foreground">
            {item.exists ? "Already in the catalog, so it is skipped" : `${count(item.endpointCount, "endpoint")}${item.payload ? "" : ", needs fixing"}`}
          </span>
        </p>
        {item.problems.length > 0 && (
          <div className="text-destructive">
            <Lines lines={item.problems} />
          </div>
        )}
        {!item.exists && item.notes.length > 0 && (
          <div className="text-muted-foreground">
            <Lines lines={item.notes} />
          </div>
        )}
      </div>
    </li>
  );
}

function Lines({ lines }: { lines: string[] }) {
  return (
    <ul className="space-y-0.5 break-words">
      {lines.map((line, i) => (
        <li key={i}>{line}</li>
      ))}
    </ul>
  );
}
