"use client";

import { useEffect, useEffectEvent, useState, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";

/**
 * An Input that reports its value after the user stops typing. Follows `value`
 * when it changes from outside (e.g. "Clear filters" or the back button).
 */
export function DebouncedInput({
  value,
  onCommit,
  delay = 350,
  ...props
}: Omit<ComponentProps<typeof Input>, "value" | "onChange" | "defaultValue"> & {
  value: string;
  onCommit: (value: string) => void;
  delay?: number;
}) {
  const [draft, setDraft] = useState(value);
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    setDraft(value);
  }

  const commit = useEffectEvent((next: string) => onCommit(next));

  useEffect(() => {
    if (draft === value) return;
    const timer = setTimeout(() => commit(draft), delay);
    return () => clearTimeout(timer);
  }, [draft, value, delay]);

  return <Input {...props} value={draft} onChange={(event) => setDraft(event.target.value)} />;
}
