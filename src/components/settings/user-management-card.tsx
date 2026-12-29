"use client";

import { useState, type FormEvent } from "react";
import { Briefcase, EllipsisVertical, Landmark, Loader2, Pencil, Power, Scale, ShieldCheck, Trash2, UserPlus, UsersRound } from "lucide-react";
import { toast } from "sonner";

import { DataTable, DataTableClear, DataTableFilter, DataTableSearch, type DataTableColumn } from "@/components/data-table/data-table";
import { MemberFormDialog } from "@/components/team/member-form-dialog";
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
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAdminUsers, useCreateUser, useDeleteUser, useMe, useMembers, useUpdateUser } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { explainSaveError } from "@/lib/api/error-message";
import { cn } from "@/lib/utils";
import { validateUserEmail } from "@/lib/validation/settings";
import { manageableRoles, ROLE_HINTS, ROLE_LABELS, ROLE_ORDER } from "@/config/roles";
import type { AdminUser, UserRole, UserStatus } from "@/types/auth";
import type { MembersResponse } from "@/types/team";

/** Someone with an account who can be put on the integration team. */
type TeamCandidate = MembersResponse["notOnTeam"][number];

const teamCandidate = (u: AdminUser): TeamCandidate => ({
  id: u.id,
  email: u.email,
  name: u.displayName || u.email,
  role: u.role === "ADMIN" ? "ADMIN" : "USER",
});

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

/** Integration team members are added from Members, with their experience, so Users adds everyone else. */
const newUserRoles = (roles: readonly UserRole[]) => roles.filter((role) => role !== "USER");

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

function AddUserDialog({
  roles,
  onCreated,
  onAddToTeam,
}: {
  roles: readonly UserRole[];
  onCreated: () => void;
  /** Given to managers: a new manager can go straight on to the integration team. */
  onAddToTeam?: (user: AdminUser) => void;
}) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<UserRole>("DIRECTOR");
  const [joinTeam, setJoinTeam] = useState(false);
  const canJoinTeam = !!onAddToTeam && role === "ADMIN";
  const [error, setError] = useState<string | null>(null);
  const createUserMutation = useCreateUser();

  function reset() {
    setEmail("");
    setRole("DIRECTOR");
    setJoinTeam(false);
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
      const { user } = await createUserMutation.mutateAsync({ email: check.email, role });
      const thenTeam = canJoinTeam && joinTeam;
      reset();
      setOpen(false);
      onCreated();
      if (thenTeam) onAddToTeam?.(user);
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
              They can sign in with this email once added. Integration team members are added from
              Members; a manager can also join the team from here.
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="flex flex-col gap-5 px-6" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="new-user-email" className={FIELD_LABEL} required>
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
            <Label htmlFor="new-user-role" className={FIELD_LABEL} required>
              Role
            </Label>
            <RoleSelect id="new-user-role" value={role} onChange={setRole} roles={newUserRoles(roles)} />
          </div>

          {canJoinTeam && (
            <Label className="flex items-start gap-3 text-sm font-normal text-foreground">
              <Checkbox checked={joinTeam} onCheckedChange={(on) => setJoinTeam(!!on)} className="mt-0.5" />
              <span>
                Also add to the integration team
                <span className="block text-xs text-muted-foreground">
                  Next, you fill in their experience, hours and skills.
                </span>
              </span>
            </Label>
          )}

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
  roles,
  open,
  onOpenChange,
}: {
  user: AdminUser;
  isSelf: boolean;
  /** The roles this person may give. */
  roles: readonly UserRole[];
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
            <Label htmlFor={`edit-email-${user.id}`} className={FIELD_LABEL} required>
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
            <Label htmlFor={`edit-role-${user.id}`} className={FIELD_LABEL} required>
              Role
            </Label>
            <RoleSelect id={`edit-role-${user.id}`} value={role} onChange={setRole} roles={roles} />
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
      setError(explainSaveError(err));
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
  roles,
  onToggleStatus,
  onAddToTeam,
}: {
  user: AdminUser;
  roles: readonly UserRole[];
  isPending: boolean;
  isSelf: boolean;
  onToggleStatus: () => void;
  /** Set when they can go on the integration team: a manager or member who isn't on it. */
  onAddToTeam?: () => void;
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
          {onAddToTeam && (
            <DropdownMenuItem className="gap-2 rounded-lg px-2.5 py-2" onClick={onAddToTeam}>
              <UsersRound className="size-3.5" />
              Add to integration team
            </DropdownMenuItem>
          )}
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

      <EditUserDialog user={user} isSelf={isSelf} roles={roles} open={editOpen} onOpenChange={setEditOpen} />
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
  if (role === "PRESIDENT") {
    return (
      <Badge variant="secondary">
        <Landmark data-icon="inline-start" />
        {ROLE_LABELS.PRESIDENT}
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
  // Managers manage every user; directors see them all but manage only the roles they may give.
  const roles = manageableRoles(meQuery.data?.user.role);
  const canOpen = roles.length > 0;
  const isManager = meQuery.data?.user.role === "ADMIN";
  // Who is on the integration team already, so the rest can be added to it from here.
  const team = useMembers({ enabled: isManager });
  const onTeam = new Set(team.data?.rows.map((m) => m.id));
  const [teamCandidateOpen, setTeamCandidateOpen] = useState<TeamCandidate | null>(null);
  const canJoinTeam = (u: AdminUser) =>
    isManager && !!team.data && (u.role === "ADMIN" || u.role === "USER") && u.status === "ACTIVE" && !onTeam.has(u.id);

  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | UserRole>("all");
  const [statusFilter, setStatusFilter] = useState<"all" | UserStatus>("all");

  const usersQuery = useAdminUsers(
    {
      search: search.trim() || undefined,
      role: roleFilter === "all" ? undefined : roleFilter,
      status: statusFilter === "all" ? undefined : statusFilter,
    },
    { enabled: canOpen },
  );
  const updateUserMutation = useUpdateUser();

  if (!canOpen) return null;

  const currentUserId = meQuery.data?.user.userId;
  const users = sortForDisplay(usersQuery.data?.users ?? [], currentUserId);

  function isPendingFor(id: string) {
    return updateUserMutation.isPending && updateUserMutation.variables?.id === id;
  }

  const columns: DataTableColumn<AdminUser>[] = [
    {
      key: "user",
      header: "User",
      fixed: true,
      value: (u) => (u.displayName ?? u.email).toLowerCase(),
      className: "whitespace-normal",
      cell: (user) => {
        const isSelf = user.id === currentUserId;
        return (
          <div className="flex items-center gap-3">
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
                {onTeam.has(user.id) && <Badge variant="secondary">Team</Badge>}
              </p>
              <p className="truncate text-[13px] text-muted-foreground">{user.email}</p>
            </div>
          </div>
        );
      },
    },
    { key: "role", header: "Role", value: (u) => ROLE_LABELS[u.role], cell: (u) => <RolePill role={u.role} /> },
    { key: "status", header: "Status", value: (u) => u.status, cell: (u) => <StatusLabel user={u} /> },
    {
      key: "actions",
      header: "Actions",
      fixed: true,
      align: "right",
      headClassName: "w-14 text-transparent select-none",
      cell: (user) =>
        roles.includes(user.role) && (
          <UserRowActions
            user={user}
            isPending={isPendingFor(user.id)}
            isSelf={user.id === currentUserId}
            roles={roles}
            onAddToTeam={canJoinTeam(user) ? () => setTeamCandidateOpen(teamCandidate(user)) : undefined}
            onToggleStatus={() =>
              updateUserMutation.mutate({
                id: user.id,
                payload: { status: user.status === "ACTIVE" ? "DISABLED" : "ACTIVE" },
              })
            }
          />
        ),
    },
  ];

  return (
    <section className="rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(15,23,43,0.04)] dark:shadow-none">
      <header className="flex flex-wrap items-start justify-between gap-3 px-6 pt-[22px] max-[620px]:px-[18px]">
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-foreground">User management</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Pre-approve sign-ins and manage who has access to the workspace
          </p>
        </div>
        <AddUserDialog
          roles={roles}
          onCreated={() => usersQuery.refetch()}
          onAddToTeam={isManager ? (u) => setTeamCandidateOpen(teamCandidate(u)) : undefined}
        />
      </header>

      <div className="px-6 pt-5 pb-4 max-[620px]:px-[18px]">
        <DataTable
          label="Users"
          columns={columns}
          rows={users}
          rowKey={(u) => u.id}
          rowLabel={(u) => u.displayName ?? u.email}
          isLoading={usersQuery.isLoading}
          empty="No users match these filters."
          toolbar={
            <>
              <DataTableSearch label="Search users" placeholder="Search by email" value={search} onChange={setSearch} />
              <DataTableFilter
                label="Role"
                items={ROLE_FILTER_ITEMS}
                value={roleFilter}
                onChange={(value) => setRoleFilter(value as "all" | UserRole)}
              />
              <DataTableFilter
                label="Status"
                items={STATUS_FILTER_ITEMS}
                value={statusFilter}
                onChange={(value) => setStatusFilter(value as "all" | UserStatus)}
              />
              <DataTableClear
                show={!!search.trim() || roleFilter !== "all" || statusFilter !== "all"}
                onClear={() => {
                  setSearch("");
                  setRoleFilter("all");
                  setStatusFilter("all");
                }}
              />
            </>
          }
        />
      </div>
      {teamCandidateOpen && (
        <MemberFormDialog
          notOnTeam={[teamCandidateOpen]}
          pickedId={teamCandidateOpen.id}
          onClose={() => setTeamCandidateOpen(null)}
          onSaved={() => {
            toast.success(`${teamCandidateOpen.name} is on the integration team`);
            setTeamCandidateOpen(null);
          }}
        />
      )}
    </section>
  );
}
