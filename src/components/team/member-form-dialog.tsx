"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { Loader2, UserPlus, UserRoundPen } from "lucide-react";

import { DialogIcon, FIELD_LABEL } from "@/components/settings/user-management-card";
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
import { Input } from "@/components/ui/input";
import { Label, RequiredMark } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { ROLE_LABELS, TEAM_MEMBER_ROLES } from "@/config/roles";
import { EXPERIENCE_HINTS, EXPERIENCE_LABELS, EXPERIENCE_LEVELS } from "@/config/team";
import { useRegisterMember, useUpdateMember } from "@/hooks";
import { explainSaveError } from "@/lib/api/error-message";
import { validateMember, type MemberForm } from "@/lib/validation/members";
import type { ExperienceLevel, MembersResponse, TeamMember, TeamRole } from "@/types/team";

const NEW_PERSON = "new";

/** Registers a member, or edits one when `member` is given. */

/** Fields the form can't save without; they get a red star. */
const REQUIRED = new Set<keyof MemberForm>(["name", "email", "jobTitle", "weeklyHours"]);
export function MemberFormDialog({
  member,
  notOnTeam = [],
  pickedId,
  onClose,
  onSaved,
}: {
  member?: TeamMember;
  notOnTeam?: MembersResponse["notOnTeam"];
  /** One of `notOnTeam` to start with, e.g. a user added to the team from Settings. */
  pickedId?: string;
  onClose: () => void;
  onSaved: (id: string) => void;
}) {
  const registering = !member;
  const picked = notOnTeam.find((p) => p.id === pickedId);
  const [form, setForm] = useState<MemberForm>({
    name: member?.name ?? (picked && picked.name !== picked.email ? picked.name : ""),
    email: member?.email ?? picked?.email ?? "",
    jobTitle: member?.jobTitle ?? "",
    experience: member?.experience ?? "NEW",
    weeklyHours: String(member?.weeklyHours ?? 32),
    skills: member?.skills.join(", ") ?? "",
    domains: member?.domains.join(", ") ?? "",
    role: (member?.role ?? picked?.role) === "ADMIN" ? "ADMIN" : "USER",
  });
  const [existing, setExisting] = useState(picked?.id ?? NEW_PERSON);
  const [error, setError] = useState<{ field?: keyof MemberForm; message: string } | null>(null);
  const register = useRegisterMember();
  const update = useUpdateMember();
  const saving = register.isPending || update.isPending;

  const set = <K extends keyof MemberForm>(field: K, value: MemberForm[K]) => {
    setForm((f) => ({ ...f, [field]: value }));
    if (!error?.field || error.field === field) setError(null);
  };
  const invalid = (field: keyof MemberForm) => error?.field === field || undefined;

  function pickExisting(id: string) {
    setExisting(id);
    const person = notOnTeam.find((p) => p.id === id);
    // Keep their current role, so picking an existing manager doesn't demote them.
    setForm((f) => ({
      ...f,
      email: person?.email ?? "",
      name: person && person.name !== person.email ? person.name : f.name,
      role: person?.role ?? f.role,
    }));
    setError(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const check = validateMember(form, registering);
    if (!check.success) {
      setError({ field: check.field, message: check.message });
      return;
    }
    try {
      if (member) {
        const { name, jobTitle, experience, weeklyHours, skills, domains, role } = check.data;
        await update.mutateAsync({
          id: member.id,
          payload: { name, jobTitle, experience, weeklyHours, skills, domains, ...(role !== member.role && { role }) },
        });
        onSaved(member.id);
      } else {
        const { id } = await register.mutateAsync(check.data);
        onSaved(id);
      }
    } catch (err) {
      setError({ message: explainSaveError(err) });
    }
  }

  const field = (id: keyof MemberForm, label: string, control: ReactNode, hint?: string, className = "space-y-1.5") => (
    <div className={className}>
      <Label htmlFor={`member-${id}`} className={FIELD_LABEL} required={REQUIRED.has(id)}>
        {label}
      </Label>
      {control}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[600px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>{registering ? <UserPlus className="size-4" /> : <UserRoundPen className="size-4" />}</DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">
              {registering ? "Add member" : `Edit ${member.name}`}
            </DialogTitle>
            <DialogDescription className="text-[13px]">
              {registering
                ? "They sign in with their own Coop Microsoft account. Experience and skills help suggest who should take a task."
                : "Experience, skills and hours feed the assignment suggestions."}
            </DialogDescription>
          </div>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="grid max-h-[calc(100dvh-160px)] gap-4 overflow-y-auto px-6 sm:grid-cols-2"
        >
          {registering && notOnTeam.length > 0 && (
            <div className="space-y-1.5 sm:col-span-2">
              <Label className={FIELD_LABEL}>Who</Label>
              <Select value={existing} onValueChange={(v) => pickExisting(String(v))}>
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {(v: string) => (v === NEW_PERSON ? "Someone new" : (notOnTeam.find((p) => p.id === v)?.name ?? v))}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NEW_PERSON}>Someone new</SelectItem>
                  {notOnTeam.map((p) => (
                    <SelectItem key={p.id} value={p.id}>
                      {p.name === p.email ? p.email : `${p.name}, ${p.email}`}
                      {p.role === "ADMIN" && `, ${ROLE_LABELS.ADMIN.toLowerCase()}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xs text-muted-foreground">People who can already sign in but aren&apos;t on the team yet.</p>
            </div>
          )}

          {field(
            "name",
            "Full name",
            <Input id="member-name" value={form.name} aria-invalid={invalid("name")} onChange={(e) => set("name", e.target.value)} />,
            registering ? "Replaced with the name from Active Directory when they first sign in." : undefined,
          )}
          {registering &&
            field(
              "email",
              "Coop email",
              <Input
                id="member-email"
                type="email"
                value={form.email}
                disabled={existing !== NEW_PERSON}
                placeholder="name@coopbankoromiasc.com"
                aria-invalid={invalid("email")}
                onChange={(e) => set("email", e.target.value)}
              />,
              "Their Microsoft sign-in.",
            )}
          {field(
            "jobTitle",
            "Job title",
            <Input
              id="member-jobTitle"
              value={form.jobTitle}
              placeholder="Integration Developer"
              aria-invalid={invalid("jobTitle")}
              onChange={(e) => set("jobTitle", e.target.value)}
            />,
          )}
          {field(
            "weeklyHours",
            "Hours a week for planned work",
            <Input
              id="member-weeklyHours"
              inputMode="numeric"
              value={form.weeklyHours}
              aria-invalid={invalid("weeklyHours")}
              onChange={(e) => set("weeklyHours", e.target.value)}
            />,
          )}

          <fieldset className="space-y-1.5 sm:col-span-2">
            <legend className={`${FIELD_LABEL} mb-1.5 font-medium`}>Experience with WSO2 <RequiredMark className="ml-0" /></legend>
            <ToggleGroup
              variant="outline"
              aria-label="Experience with WSO2"
              value={[form.experience]}
              onValueChange={(value) => value[0] && set("experience", value[0] as ExperienceLevel)}
              className="flex flex-wrap justify-start gap-1.5"
            >
              {EXPERIENCE_LEVELS.map((level) => (
                <ToggleGroupItem
                  key={level}
                  value={level}
                  className="rounded-full px-3.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-strong"
                >
                  {EXPERIENCE_LABELS[level]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-xs text-muted-foreground">{EXPERIENCE_HINTS[form.experience as ExperienceLevel]}</p>
          </fieldset>

          <fieldset className="space-y-1.5 sm:col-span-2">
            <legend className={`${FIELD_LABEL} mb-1.5 font-medium`}>Role on the team <RequiredMark className="ml-0" /></legend>
            <ToggleGroup
              variant="outline"
              aria-label="Role on the team"
              value={[form.role]}
              onValueChange={(value) => value[0] && set("role", value[0] as TeamRole)}
              className="flex flex-wrap justify-start gap-1.5"
            >
              {TEAM_MEMBER_ROLES.map((role) => (
                <ToggleGroupItem
                  key={role}
                  value={role}
                  className="rounded-full px-3.5 aria-pressed:border-primary aria-pressed:bg-primary-soft aria-pressed:text-primary-strong"
                >
                  {ROLE_LABELS[role]}
                </ToggleGroupItem>
              ))}
            </ToggleGroup>
            <p className="text-xs text-muted-foreground">
              {form.role === "ADMIN"
                ? "Assigns requests, manages users and settings."
                : "Delivers the requests assigned to them."}
            </p>
          </fieldset>

          {field(
            "skills",
            "Skills",
            <Input
              id="member-skills"
              value={form.skills}
              placeholder="WSO2 Micro Integrator, WSO2 API Manager, ISO 20022"
              aria-invalid={invalid("skills")}
              onChange={(e) => set("skills", e.target.value)}
            />,
            "Separate with commas.",
            "space-y-1.5 sm:col-span-2",
          )}
          {field(
            "domains",
            "Business areas delivered before",
            <Input
              id="member-domains"
              value={form.domains}
              placeholder="Payments, Wallets, Lending"
              aria-invalid={invalid("domains")}
              onChange={(e) => set("domains", e.target.value)}
            />,
            "Matched against the API catalog's domains, so past money projects count when similar work comes in.",
            "space-y-1.5 sm:col-span-2",
          )}

          {error && (
            <Alert variant="destructive" className="sm:col-span-2">
              <AlertDescription>{error.message}</AlertDescription>
            </Alert>
          )}

          <DialogFooter className="-mx-6 mt-1 flex-row justify-end border-t border-line-soft px-6 pt-4 pb-5 sm:col-span-2 max-[620px]:[&>*]:flex-1">
            <DialogClose render={<Button variant="outline" />}>Cancel</DialogClose>
            <Button type="submit" disabled={saving}>
              {saving && <Loader2 data-icon="inline-start" className="animate-spin" />}
              {registering ? "Add member" : "Save changes"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
