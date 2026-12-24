"use client"

import * as React from "react"
import { cn } from "cn"

/** The red star after a required field's label; screen readers hear "required". */
function RequiredMark({ className }: { className?: string }) {
  return (
    <span className={cn("-ml-1 text-destructive", className)}>
      <span aria-hidden>*</span>
      <span className="sr-only">(required)</span>
    </span>
  )
}

function Label({
  className,
  required,
  children,
  ...props
}: React.ComponentProps<"label"> & {
  /** Shows a red star after the text. */
  required?: boolean
}) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        className
      )}
      {...props}
    >
      {children}
      {required && <RequiredMark />}
    </label>
  )
}

export { Label, RequiredMark }
