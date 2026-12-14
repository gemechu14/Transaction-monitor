"use client";

import { useCallback } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

export type SearchParamChanges = Record<string, string | number | null | undefined>;

/**
 * The current URL search params plus a setter that merges changes into them.
 * Empty values (`null`, `undefined`, `""`) remove the key. Uses `replace`, so
 * filter changes don't fill the back-button history.
 *
 * Components using this must sit inside a `<Suspense>` boundary.
 */
export function useSearchParamsState() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();

  const update = useCallback(
    (changes: SearchParamChanges) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      const query = next.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  return [searchParams, update] as const;
}
