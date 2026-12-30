"use client";

import { Copy, Mail } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatDateTime, formatFullDate } from "@/lib/date";
import type { TeamMember } from "@/types/team";

async function copyEmail(email: string) {
  try {
    await navigator.clipboard.writeText(email);
    toast.success("Email copied");
  } catch {
    toast.error("Couldn't copy the email");
  }
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:grid-cols-[9rem_1fr] sm:gap-3">
      <dt className="text-xs text-muted-foreground sm:pt-0.5">{label}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </div>
  );
}

function Tags({ items, none }: { items: string[]; none: string }) {
  return items.length ? (
    <span className="flex flex-wrap gap-1.5">
      {items.map((item) => (
        <Badge key={item} variant="secondary">
          {item}
        </Badge>
      ))}
    </span>
  ) : (
    <span className="text-muted-foreground">{none}</span>
  );
}

/** How to reach a teammate, and what they work on. */
export function MemberDetails({ member }: { member: TeamMember }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">Details</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3">
          <Row label="Email">
            <span className="flex flex-wrap items-center gap-2">
              <a href={`mailto:${member.email}`} className="break-all font-medium text-primary hover:underline">
                {member.email}
              </a>
              <Button variant="ghost" size="icon-sm" aria-label="Copy email" onClick={() => void copyEmail(member.email)}>
                <Copy />
              </Button>
              <Button variant="outline" size="sm" nativeButton={false} render={<a href={`mailto:${member.email}`} />}>
                <Mail data-icon="inline-start" />
                Send an email
              </Button>
            </span>
          </Row>
          <Row label="Job title">{member.jobTitle || <span className="text-muted-foreground">Not set</span>}</Row>
          <Row label="Role">{member.role === "ADMIN" ? "Manager" : "Member"}, {member.experienceLabel.toLowerCase()}</Row>
          <Row label="Skills">
            <Tags items={member.skills} none="None listed" />
          </Row>
          <Row label="Business areas">
            <Tags items={member.domains} none="None listed" />
          </Row>
          <Row label="Hours a week">{member.weeklyHours} h</Row>
          <Row label="On the team since">
            {formatFullDate(member.joinedAt)}
            {member.deactivatedAt && `, left ${formatFullDate(member.deactivatedAt)}`}
          </Row>
          {member.createdAt && (
            <Row label="Added to the team">
              {formatFullDate(member.createdAt)}
              {member.createdBy && ` by ${member.createdBy.name}`}
            </Row>
          )}
          <Row label="Last signed in">
            {member.lastLoginAt ? formatDateTime(member.lastLoginAt) : <span className="text-muted-foreground">Never</span>}
          </Row>
        </dl>
      </CardContent>
    </Card>
  );
}
