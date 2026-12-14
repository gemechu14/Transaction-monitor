"use client";

import { useState } from "react";
import { CalendarDays, FileBarChart, TriangleAlert, type LucideIcon } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useMe } from "@/hooks";
import { cn } from "@/lib/utils";

import type { ExportRequest, ReportAuthor } from "./report-builders";
import { ExportMenu } from "./export-menu";
import { ReportPreview } from "./report-preview";
import { accessLevel, reportAuthor } from "./report-spec";

export interface ReportTemplate {
  id: string;
  title: string;
  description: string;
  /** What the report contains, as short items. */
  includes: string[];
  icon: LucideIcon;
  /** Undefined while the figures are loading or unavailable. */
  build: (author: ReportAuthor) => ExportRequest | undefined;
}

export const TEMPLATE_ICONS = { pulse: FileBarChart, daily: CalendarDays, spikes: TriangleAlert };

/** Rows shown per table in the on-page preview; the download has them all. */
const PREVIEW_ROWS = 40;

/**
 * Report templates on the left; the selected one's preview on the right, with the
 * PDF, Excel and CSV downloads in its header.
 */
export function ReportTemplatesTab({
  templates,
  isLoading,
}: {
  templates: ReportTemplate[];
  isLoading?: boolean;
}) {
  const [selectedId, setSelectedId] = useState(templates[0]?.id);
  const user = useMe().data?.user;
  const selected = templates.find((t) => t.id === selectedId) ?? templates[0];
  const report = selected?.build({
    preparedBy: reportAuthor(user),
    accessLevel: accessLevel(user?.role),
    generatedAt: new Date(),
  });

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[300px_minmax(0,1fr)]">
      <div role="group" aria-label="Report templates" className="flex flex-col gap-3">
        {templates.map((template) => {
          const Icon = template.icon;
          const active = template.id === selected?.id;
          return (
            <Button
              key={template.id}
              type="button"
              variant="outline"
              aria-pressed={active}
              onClick={() => setSelectedId(template.id)}
              className={cn(
                "h-auto flex-col items-start gap-2 rounded-xl bg-card p-4 text-left whitespace-normal hover:bg-card dark:bg-card dark:hover:bg-card",
                active && "border-primary ring-1 ring-primary dark:border-primary",
              )}
            >
              <span className="flex w-full items-center gap-2">
                <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-primary">
                  <Icon className="size-4" />
                </span>
                <span className="text-sm font-semibold text-foreground">{template.title}</span>
                <Badge variant="success" className="ml-auto">
                  Live
                </Badge>
              </span>
              <span className="text-sm font-normal text-muted-foreground">{template.description}</span>
              <ul className="list-disc space-y-0.5 pl-5 text-xs font-normal text-muted-foreground">
                {template.includes.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </Button>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <CardTitle>{selected?.title ?? "Report"}</CardTitle>
              <CardDescription>
                What the download contains, for the source and period selected above.
              </CardDescription>
            </div>
            {selected && <ExportMenu size="sm" disabled={!report} getReport={selected.build} />}
          </div>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          ) : report ? (
            <ReportPreview spec={report.spec} maxRows={PREVIEW_ROWS} />
          ) : (
            <p className="text-sm text-muted-foreground">
              The figures for this report aren&apos;t available yet.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
