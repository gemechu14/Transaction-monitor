"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Briefcase, EllipsisVertical, Loader2, Pencil, Power, Scale, Search, ShieldCheck, Trash2, UserPlus } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useAdminUsers, useCreateUser, useDeleteUser, useMe, useUpdateUser } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { cn } from "@/lib/utils";
import { validateUserEmail } from "@/lib/validation/settings";
import { ROLE_HINTS, ROLE_LABELS, ROLE_ORDER } from "@/config/roles";
import type { AdminUser, UserRole, UserStatus } from "@/types/auth";

const ROLE_FILTER_ITEMS: Record<string, string> = {
  all: "All roles",
  ...Object.fromEntries(ROLE_ORDER.map((role) => [role, ROLE_LABELS[role]])),
};
const STATUS_FILTER_ITEMS: Record<string, string> = {
  all: "All statuses",
  ACTIVE: "Active",
  DISABLED: "Disabled",
};

const ROLE_ITEMS: Record<UserRole, string> = ROLE_LABELS;

/** Integration team members are registered from Members, with their experience, so Users adds everyone else. */
const NEW_USER_ROLES = ROLE_ORDER.filter((role) => role !== "USER");

/** Form field label, shared by the Settings dialogs. */
export const FIELD_LABEL = "text-[13px] text-foreground-2";

function initialsFor(user: AdminUser): string {
  const source = (user.displayName || user.email).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1 || !user.displayName) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

/** Display order only: you first, then active before disabled, then A–Z. */
function sortForDisplay(users: AdminUser[], currentUserId?: string): AdminUser[] {
  const name = (u: AdminUser) => (u.displayName ?? u.email).toLowerCase();
  return [...users].sort(
    (a, b) =>
      Number(b.id === currentUserId) - Number(a.id === currentUserId) ||
      Number(a.status !== "ACTIVE") - Number(b.status !== "ACTIVE") ||
      name(a).localeCompare(name(b)),
  );
}

export function DialogIcon({ tone = "primary", children }: { tone?: "primary" | "bad"; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center rounded-full",
        tone === "bad" ? "bg-bad-soft text-bad" : "bg-primary-soft text-primary-strong",
      )}
    >
      {children}
    </span>
  );
}

function RoleSelect({
  id,
  value,
  onChange,
  roles = ROLE_ORDER,
}: {
  /** Matches the field label's `htmlFor`. */
  id: string;
  value: UserRole;
  onChange: (role: UserRole) => void;
  roles?: readonly UserRole[];
}) {
  return (
    <Select items={ROLE_ITEMS} value={value} onValueChange={(next) => onChange(next as UserRole)}>
      <SelectTrigger id={id} className="w-full">
        <SelectValue />
      </SelectTrigger>
      <SelectContent className="p-1.5">
        {roles.map((role) => (
          <SelectItem key={role} value={role} className="rounded-lg px-3 py-2.5 not-first:mt-1">
            <span className="flex flex-col">
              <span>{ROLE_ITEMS[role]}</span>
              <span className="text-xs text-muted-foreground">{ROLE_HINTS[role]}</span>
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

function AddUserDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("DIRECTOR");
  const [error, setError] = useState<string | null>(null);
  const createUserMutation = useCreateUser();

  function reset() {
    setEmail("");
    setRole("DIRECTOR");
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateUserEmail(email);
    if (!check.success) {
      setError(check.error);
      return;
    }
    setError(null);
    try {
      await createUserMutation.mutateAsync({ email: check.email, role });
      reset();
      setOpen(false);
      onCreated();
    } catch (err) {
      if (err instanceof AuthApiError && err.status === 409) {
        setError("This user has already been pre-approved.");
      } else if (err instanceof AuthApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) reset();
      }}
    >
      <DialogTrigger render={<Button />}>
        <UserPlus data-icon="inline-start" />
        Add user
      </DialogTrigger>
      <DialogContent className="max-w-[460px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <UserPlus className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Add user</DialogTitle>
            <DialogDescription className="text-[13px]">
              They can sign in with this email once added. Integration team members are registered from
              Members.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 px-6" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="new-user-email" className={FIELD_LABEL}>
              Work email
            </Label>
            <Input
              id="new-user-email"
              type="email"
              autoComplete="off"
              placeholder="name@coopbankoromiasc.com"
              aria-invalid={!!error}
              aria-describedby={error ? "new-user-error" : undefined}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {error && (
              <p id="new-user-error" role="alert" className="text-[13px] font-medium text-bad">
                {error}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="new-user-role" className={FIELD_LABEL}>
              Role
            </Label>
            <RoleSelect id="new-user-role" value={role} onChange={setRole} roles={NEW_USER_ROLES} />
          </div>

          <DialogFooter className="-mx-6 mt-1 border-t border-line-soft px-6 pt-4 pb-5 flex-row justify-end max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={createUserMutation.isPending}>
              {createUserMutation.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Add user
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EditUserDialog({
  user,
  isSelf,
  open,
  onOpenChange,
}: {
  user: AdminUser;
  isSelf: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [email, setEmail] = useState(user.email);
  const [role, setRole] = useState<UserRole>(user.role);
  const [error, setError] = useState<string | null>(null);
  // const [status, setStatus] = useState<UserStatus>(user.status); // status now only changes via the confirmed Enable/Disable action
  const updateUserMutation = useUpdateUser();

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateUserEmail(email);
    if (!check.success) {
      setError(check.error);
      return;
    }
    const trimmedEmail = check.email;
    setError(null);
    const emailChanged = trimmedEmail.toLowerCase() !== user.email.toLowerCase();
    try {
      await updateUserMutation.mutateAsync({
        id: user.id,
        payload: emailChanged ? { email: trimmedEmail, role } : { role },
      });
      onOpenChange(false);
    } catch (err) {
      if (err instanceof AuthApiError && err.status === 409) {
        setError("Another user already has this email.");
      } else if (err instanceof AuthApiError) {
        setError(err.message);
      } else {
        setError("Something went wrong. Please try again.");
      }
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) {
          setEmail(user.email);
          setRole(user.role);
          setError(null);
          // setStatus(user.status);
        }
      }}
    >
      <DialogContent className="max-w-[460px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <Pencil className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Edit user</DialogTitle>
            <DialogDescription className="text-[13px]">
              Update {user.displayName ?? user.email}&apos;s email and role.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 px-6" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor={`edit-email-${user.id}`} className={FIELD_LABEL}>
              Work email
            </Label>
            <Input
              id={`edit-email-${user.id}`}
              type="email"
              autoComplete="off"
              disabled={isSelf}
              aria-invalid={!!error}
              aria-describedby={error ? `edit-error-${user.id}` : undefined}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
            />
            {/* Sign-in matches the AD email against this registry, so changing your own would lock you out. */}
            {isSelf && <p className="text-xs text-muted-foreground">You can&apos;t change your own email.</p>}
            {error && (
              <p id={`edit-error-${user.id}`} role="alert" className="text-[13px] font-medium text-bad">
                {error}
              </p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor={`edit-role-${user.id}`} className={FIELD_LABEL}>
              Role
            </Label>
            <RoleSelect id={`edit-role-${user.id}`} value={role} onChange={setRole} />
          </div>

          {/*
          Status now changes only through the confirmed Enable/Disable action in the row menu.
          <div className="space-y-2">
            <label htmlFor={`edit-status-${user.id}`} className="text-sm font-medium text-foreground">
              Status
            </label>
            <Select
              items={{ ACTIVE: "Active", DISABLED: "Disabled" }}
              value={status}
              onValueChange={(value) => setStatus(value as UserStatus)}
            >
              <SelectTrigger id={`edit-status-${user.id}`} className="h-10! w-full text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE" className="text-base">
                  Active
                </SelectItem>
                <SelectItem value="DISABLED" className="text-base">
                  Disabled
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
          */}

          <DialogFooter className="-mx-6 mt-1 border-t border-line-soft px-6 pt-4 pb-5 flex-row justify-end max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={updateUserMutation.isPending}>
              {updateUserMutation.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
              Save
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ToggleStatusDialog({
  user,
  open,
  onOpenChange,
  onConfirm,
  isPending,
}: {
  user: AdminUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isPending: boolean;
}) {
  const willDisable = user.status === "ACTIVE";
  const name = user.displayName ?? user.email;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[420px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon tone={willDisable ? "bad" : "primary"}>
            <Power className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">
              {willDisable ? `Disable ${name}?` : `Enable ${name}?`}
            </DialogTitle>
            <DialogDescription className="text-[13px]">
              {willDisable ? `${name} will no longer be able to sign in.` : `${name} will regain access to sign in.`}
            </DialogDescription>
          </div>
        </DialogHeader>

        <DialogFooter className="mt-1 border-t border-line-soft px-6 pt-4 pb-5 flex-row justify-end max-[620px]:[&>*]:flex-1">
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button variant={willDisable ? "destructive" : "default"} disabled={isPending} onClick={onConfirm}>
            {isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
            {willDisable ? "Disable access" : "Enable access"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function DeleteUserDialog({
  user,
  open,
  onOpenChange,
}: {
  user: AdminUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [error, setError] = useState<string | null>(null);
  const deleteUserMutation = useDeleteUser();
  const name = user.displayName ?? user.email;

  async function handleConfirm() {
    setError(null);
    try {
      await deleteUserMutation.mutateAsync(user.id);
      onOpenChange(false);
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : "Something went wrong. Please try again.");
    }
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        onOpenChange(next);
        if (next) setError(null);
      }}
    >
      <DialogContent className="max-w-[420px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon tone="bad">
            <Trash2 className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">Delete {name}?</DialogTitle>
            <DialogDescription className="text-[13px]">
              {name} will be removed from the workspace and can no longer sign in. To keep the record, disable
              access instead.
            </DialogDescription>
            {error && (
              <p role="alert" className="pt-1 text-[13px] font-medium text-bad">
                {error}
              </p>
            )}
          </div>
        </DialogHeader>

        <DialogFooter className="mt-1 border-t border-line-soft px-6 pt-4 pb-5 flex-row justify-end max-[620px]:[&>*]:flex-1">
          <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
          <Button variant="destructive" disabled={deleteUserMutation.isPending} onClick={handleConfirm}>
            {deleteUserMutation.isPending && <Loader2 data-icon="inline-start" className="animate-spin" />}
            Delete user
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function UserRowActions({
  user,
  isPending,
  isSelf,
  onToggleStatus,
}: {
  user: AdminUser;
  isPending: boolean;
  isSelf: boolean;
  onToggleStatus: () => void;
}) {
  const [editOpen, setEditOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <Button
              variant="ghost"
              size="icon"
              disabled={isPending}
              aria-label={`Actions for ${user.displayName ?? user.email}`}
              className="text-muted-foreground"
            />
          }
        >
          {isPending ? <Loader2 className="animate-spin" /> : <EllipsisVertical />}
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-[210px] rounded-xl p-1.5">
          <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2" onClick={() => setEditOpen(true)}>
            <Pencil className="size-3.5" />
            Edit user
          </DropdownMenuItem>
          <DropdownMenuItem
            variant={user.status === "ACTIVE" ? "destructive" : "default"}
            disabled={isSelf}
            className="gap-2 rounded-lg px-2.5 py-2"
            onClick={() => setConfirmOpen(true)}
          >
            <Power className="size-3.5" />
            {user.status === "ACTIVE" ? "Disable access" : "Enable access"}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            disabled={isSelf}
            className="gap-2 rounded-lg px-2.5 py-2"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 className="size-3.5" />
            Delete user
          </DropdownMenuItem>
          {isSelf && (
            <>
              <DropdownMenuSeparator />
              <p className="px-2.5 py-1.5 text-xs text-muted-foreground">
                You can&apos;t disable or delete your own account.
              </p>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <EditUserDialog user={user} isSelf={isSelf} open={editOpen} onOpenChange={setEditOpen} />
      <DeleteUserDialog user={user} open={deleteOpen} onOpenChange={setDeleteOpen} />
      <ToggleStatusDialog
        user={user}
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        isPending={isPending}
        onConfirm={() => {
          onToggleStatus();
          setConfirmOpen(false);
        }}
      />
    </>
  );
}

function RolePill({ role }: { role: UserRole }) {
  if (role === "ADMIN") {
    return (
      <Badge variant="info">
        <ShieldCheck data-icon="inline-start" />
        {ROLE_LABELS.ADMIN}
      </Badge>
    );
  }
  if (role === "RECONCILIATION") {
    return (
      <Badge variant="secondary">
        <Scale data-icon="inline-start" />
        {ROLE_LABELS.RECONCILIATION}
      </Badge>
    );
  }
  if (role === "DIRECTOR") {
    return (
      <Badge variant="secondary">
        <Briefcase data-icon="inline-start" />
        {ROLE_LABELS.DIRECTOR}
      </Badge>
    );
  }
  return <Badge variant="outline">{ROLE_LABELS.USER}</Badge>;
}

function StatusLabel({ user }: { user: AdminUser }) {
  if (user.status === "DISABLED") {
    return (
      <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
        <span className="size-2 shrink-0 rounded-full bg-reversed" aria-hidden />
        Disabled
      </span>
    );
  }
  return (
    <div>
      <span className="inline-flex items-center gap-2 text-sm font-medium text-foreground">
        <span className="size-2 shrink-0 rounded-full bg-good" aria-hidden />
        Active
      </span>
      {/* Display only: an active user who has never signed in is still waiting on their first sign-in. */}
      {!user.lastLoginAt && <p className="pl-4 text-xs text-muted-foreground">Waiting for first sign-in</p>}
    </div>
  );
}

export function UserManagementCard() {
  const meQuery = useMe();
  const isAdmin = meQuery.data?.user.role === "ADMIN";

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserStatus>("all");

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const usersQuery = useAdminUsers(
    {
      search: debouncedSearch || undefined,
      role: roleFilter === "all" ? undefined : roleFilter,
      status: statusFilter === "all" ? undefined : statusFilter,
    },
    { enabled: isAdmin },
  );
  const updateUserMutation = useUpdateUser();

  if (!isAdmin) return null;

  const currentUserId = meQuery.data?.user.userId;
  const users = sortForDisplay(usersQuery.data?.users ?? [], currentUserId);

  function isPendingFor(id: string) {
    return updateUserMutation.isPending && updateUserMutation.variables?.id === id;
  }

  return (
    <section className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(15,23,43,0.04)] dark:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-3 px-6 pt-[22px] max-[620px]:px-[18px]">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">User management</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Pre-approve sign-ins and manage who has access to the workspace
          </p>
        </div>
        <AddUserDialog onCreated={() => usersQuery.refetch()} />
      </header>

      {/* On phones: search across the full width, then the two filters side by side. */}
      <div className="flex flex-wrap items-center gap-2 px-6 pt-5 pb-4 max-[620px]:grid max-[620px]:grid-cols-2 max-[620px]:px-[18px]">
        <div className="relative min-w-[220px] flex-1 max-[620px]:col-span-2 max-[620px]:min-w-0">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            aria-label="Search users"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by email"
            className="pl-9"
          />
        </div>

        <Select
          items={ROLE_FILTER_ITEMS}
          value={roleFilter}
          onValueChange={(value) => setRoleFilter(value as "all" | UserRole)}
        >
          <SelectTrigger aria-label="Filter by role" className="w-36 max-[620px]:w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(ROLE_FILTER_ITEMS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          items={STATUS_FILTER_ITEMS}
          value={statusFilter}
          onValueChange={(value) => setStatusFilter(value as "all" | UserStatus)}
        >
          <SelectTrigger aria-label="Filter by status" className="w-40 max-[620px]:w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.entries(STATUS_FILTER_ITEMS).map(([value, label]) => (
              <SelectItem key={value} value={value}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Under 640px the Role and Status columns fold into the user cell, so nothing scrolls sideways. */}
      <Table className="max-[640px]:table-fixed">
          <TableHeader>
            <TableRow className="border-t border-line-soft hover:bg-transparent">
              <TableHead scope="col" className="pr-4 pl-6 text-xs text-muted-foreground max-[640px]:pl-[18px]">User</TableHead>
              <TableHead scope="col" className="px-4 text-xs text-muted-foreground max-[640px]:hidden">Role</TableHead>
              <TableHead scope="col" className="px-4 text-xs text-muted-foreground max-[640px]:hidden">Status</TableHead>
              <TableHead scope="col" className="pr-6 pl-4 text-right max-[640px]:w-14 max-[640px]:pr-3 max-[640px]:pl-0">
                <span className="sr-only">Actions</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {usersQuery.isLoading ? (
              Array.from({ length: 4 }).map((_, index) => (
                <TableRow key={index} className="h-16 hover:bg-transparent">
                  <TableCell className="pr-4 pl-6 max-[640px]:pl-[18px]">
                    <div className="flex items-center gap-3">
                      <Skeleton className="size-[38px] shrink-0 rounded-full" />
                      <div className="min-w-0 space-y-1.5">
                        <Skeleton className="h-3.5 w-32 max-w-full" />
                        <Skeleton className="h-3 w-44 max-w-full" />
                      </div>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 max-[640px]:hidden">
                    <Skeleton className="h-6 w-16 rounded-full" />
                  </TableCell>
                  <TableCell className="px-4 max-[640px]:hidden">
                    <Skeleton className="h-4 w-20" />
                  </TableCell>
                  <TableCell className="pr-6 pl-4 max-[640px]:pr-3 max-[640px]:pl-0" />
                </TableRow>
              ))
            ) : users.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={4} className="h-28 text-center text-sm text-muted-foreground">
                  No users match these filters.
                </TableCell>
              </TableRow>
            ) : (
              users.map((user) => {
                const isSelf = user.id === currentUserId;
                return (
                  <TableRow key={user.id} className="h-16">
                    <TableCell className="py-2.5 pr-4 pl-6 whitespace-normal max-[640px]:pl-[18px]">
                      <div className="flex items-center gap-3 max-[640px]:items-start">
                        <span
                          className={cn(
                            "flex size-[38px] shrink-0 items-center justify-center rounded-full text-[13px] font-bold",
                            isSelf ? "bg-orange text-[#3a2618]" : "bg-primary-soft text-primary-strong",
                          )}
                          aria-hidden
                        >
                          {initialsFor(user)}
                        </span>
                        <div className="min-w-0">
                          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
                            <span className="truncate">{user.displayName ?? user.email}</span>
                            {isSelf && <Badge variant="warning">You</Badge>}
                          </p>
                          <p className="truncate text-[13px] text-muted-foreground">{user.email}</p>
                          {/* Role and status, shown here when their columns are hidden. */}
                          <div className="mt-2 hidden flex-wrap items-start gap-x-3 gap-y-1 max-[640px]:flex">
                            <RolePill role={user.role} />
                            <StatusLabel user={user} />
                          </div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 max-[640px]:hidden">
                      <RolePill role={user.role} />
                    </TableCell>
                    <TableCell className="px-4 max-[640px]:hidden">
                      <StatusLabel user={user} />
                    </TableCell>
                    <TableCell className="pr-6 pl-4 text-right max-[640px]:pr-3 max-[640px]:pl-0">
                      <UserRowActions
                        user={user}
                        isPending={isPendingFor(user.id)}
                        isSelf={isSelf}
                        onToggleStatus={() =>
                          updateUserMutation.mutate({
                            id: user.id,
                            payload: { status: user.status === "ACTIVE" ? "DISABLED" : "ACTIVE" },
                          })
                        }
                      />
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
      </Table>

      <footer className="border-t border-line-soft px-6 py-3.5 text-[13px] text-muted-foreground max-[620px]:px-[18px]">
        {usersQuery.isLoading
          ? "Loading users…"
          : `Showing ${users.length} ${users.length === 1 ? "user" : "users"}`}
      </footer>
    </section>
  );
}
