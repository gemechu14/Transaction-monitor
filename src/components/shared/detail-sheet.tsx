"use client";

import type { ReactNode } from "react";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/** A right-hand side panel for one record: title, optional badge, scrolling body, optional footer. */
export function DetailSheet({
  open,
  onOpenChange,
  title,
  description,
  badge,
  footer,
  children,
  className,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Shown next to the title, e.g. a StatusBadge. */
  badge?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className={cn("w-full gap-0 data-[side=right]:sm:max-w-md", className)}
      >
        <SheetHeader className="border-b border-border pr-12">
          <div className="flex flex-wrap items-center gap-2">
            <SheetTitle className="text-base font-semibold">{title}</SheetTitle>
            {badge}
          </div>
          {description && <SheetDescription>{description}</SheetDescription>}
        </SheetHeader>

        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4">{children}</div>

        {footer && (
          <SheetFooter className="flex-row justify-end border-t border-border">{footer}</SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}

/** A titled block inside a DetailSheet. */
export function DetailSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
        {title}
      </h3>
      {children}
    </section>
  );
}

export interface DetailField {
  label: string;
  value: ReactNode;
  /** Span both columns, for long values such as references. */
  wide?: boolean;
}

/** Label and value pairs in two columns. Empty values show a dash. */
export function DetailFields({ fields }: { fields: DetailField[] }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
      {fields.map((field) => (
        <div key={field.label} className={cn("min-w-0", field.wide && "col-span-2")}>
          <dt className="text-xs text-muted-foreground">{field.label}</dt>
          <dd className="mt-0.5 text-sm font-medium break-words text-foreground">
            {field.value === null || field.value === undefined || field.value === ""
              ? "—"
              : field.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}
