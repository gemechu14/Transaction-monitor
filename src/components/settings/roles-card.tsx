"use client";

import { Briefcase, Check, Eye, Minus, Scale, ShieldCheck, UserRound, type LucideIcon } from "lucide-react";

import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useRoles } from "@/hooks";
import { formatNumber } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { UserRole } from "@/types/auth";
import type { Access } from "@/types/roles";

const ROLE_ICONS: Record<UserRole, LucideIcon> = {
  ADMIN: ShieldCheck,
  USER: UserRound,
  DIRECTOR: Briefcase,
  RECONCILIATION: Scale,
};

const ACCESS_STYLES: Record<Access, { icon: LucideIcon; className: string }> = {
  full: { icon: Check, className: "bg-primary-soft text-primary-strong" },
  own: { icon: UserRound, className: "bg-status-pending/15 text-amber-700 dark:text-status-pending" },
  view: { icon: Eye, className: "bg-muted text-foreground-2" },
  none: { icon: Minus, className: "text-muted-foreground" },
};

/**
 * The four roles, how many people hold each and what each may do. Roles are changed
 * per person in User management; the integration team's member/manager also on Members.
 */
export function RolesCard() {
  const roles = useRoles();
  const data = roles.data;

  return (
    <section className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(15,23,43,0.04)] dark:shadow-none">
      <header className="px-6 pt-[22px] max-[620px]:px-[18px]">
        <h2 className="text-base font-semibold text-foreground">Roles and access</h2>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          What each role may do. Change someone&apos;s role in User management; there is always at least one active manager.
        </p>
      </header>

      <div className="grid gap-3 px-6 pt-5 sm:grid-cols-2 xl:grid-cols-4 max-[620px]:px-[18px]">
        {roles.isPending || !data
          ? Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)
          : data.roles.map((r) => {
              const Icon = ROLE_ICONS[r.id];
              return (
                <div key={r.id} className="space-y-1.5 rounded-xl border border-border p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                      <Icon className="size-4 text-muted-foreground" />
                      {r.label}
                    </p>
                    <span className="text-sm text-muted-foreground tabular-nums">
                      {formatNumber(r.people)} {r.people === 1 ? "person" : "people"}
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-muted-foreground">{r.description}</p>
                </div>
              );
            })}
      </div>

      <div className="px-6 pt-5 pb-6 max-[620px]:px-[18px]">
        {roles.isPending || !data ? (
          <Skeleton className="h-64 w-full" />
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="min-w-56">Can do</TableHead>
                  {data.roles.map((r) => (
                    <TableHead key={r.id} className="text-center">
                      {r.label}
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.capabilities.map((c) => (
                  <TableRow key={`${c.area}-${c.label}`}>
                    <TableCell>
                      <span className="block text-xs text-muted-foreground">{c.area}</span>
                      <span className="text-sm text-foreground">{c.label}</span>
                    </TableCell>
                    {data.roles.map((r) => {
                      const access = c.access[r.id];
                      const style = ACCESS_STYLES[access];
                      return (
                        <TableCell key={r.id} className="text-center">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                              style.className,
                            )}
                          >
                            <style.icon className="size-3" aria-hidden />
                            {data.accessLabels[access]}
                          </span>
                        </TableCell>
                      );
                    })}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </div>
    </section>
  );
}
