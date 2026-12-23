"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

import { canOpenPath, homePathFor } from "@/config/nav";
import { useMe } from "@/hooks";

/**
 * Gates the dashboard routes behind a valid session. There's no server-side
 * session check available (the auth backend may live on a different origin
 * than this app), so this relies on a client-side `GET /api/auth/me` — see
 * FRONTEND_INTEGRATION.md.
 */
export function AuthGate({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const meQuery = useMe();
  const role = meQuery.data?.user.role;
  const allowed = !meQuery.data?.user || canOpenPath(role, pathname);

  useEffect(() => {
    if (meQuery.isError) {
      router.replace("/login");
    }
  }, [meQuery.isError, router]);

  // Pages outside the user's role go to their own dashboard's home page.
  useEffect(() => {
    if (meQuery.data?.user && !allowed) {
      router.replace(homePathFor(role));
    }
  }, [meQuery.data, allowed, role, router]);

  if (meQuery.data?.user && allowed) {
    return children;
  }

  return (
    <div className="flex h-svh w-full items-center justify-center bg-background">
      <Loader2 className="size-6 animate-spin text-muted-foreground" />
    </div>
  );
}
