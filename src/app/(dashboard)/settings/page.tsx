"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Building2, GitCompareArrows, KeyRound, Radio, Scale, Target, Timer, Users } from "lucide-react";
// import {
//   AlertTriangle,
//   Mail,
//   MessageSquare,
//   Save,
//   ShieldCheck,
//   Webhook,
//   type LucideIcon,
// } from "lucide-react";

import { ChannelConfigCard } from "@/components/settings/channel-config-card";
import { BrandingTab, MatchingTab, SlaTab, TargetsTab, WeightsTab } from "@/components/settings/hub-settings-tabs";
import { RolesCard } from "@/components/settings/roles-card";
import { UserManagementCard } from "@/components/settings/user-management-card";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent } from "@/components/ui/card"; // the disabled sections below use Card
// import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// import { Input } from "@/components/ui/input";
// import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
// import { Switch } from "@/components/ui/switch";
// import { CHANNEL_LIST, type ChannelId } from "@/config/channels";
import { useMe } from "@/hooks";

type SettingsTab = "users" | "roles" | "channels" | "branding" | "sla" | "weights" | "matching" | "targets";

const SETTINGS_TABS: { value: SettingsTab; label: string; icon: typeof Users }[] = [
  { value: "users", label: "User management", icon: Users },
  { value: "roles", label: "Roles and access", icon: KeyRound },
  { value: "channels", label: "Channel configuration", icon: Radio },
  { value: "branding", label: "Team and branding", icon: Building2 },
  { value: "sla", label: "SLAs and thresholds", icon: Timer },
  { value: "weights", label: "Priority weights", icon: Scale },
  { value: "matching", label: "Matching rules", icon: GitCompareArrows },
  { value: "targets", label: "Targets and effort", icon: Target },
];

// interface ChannelThreshold {
//   failureRatePct: number;
//   latencyMs: number;
// }
//
// const DEFAULT_THRESHOLDS: Record<ChannelId, ChannelThreshold> = Object.fromEntries(
//   CHANNEL_LIST.map((c) => [c.id, { failureRatePct: 2, latencyMs: 1500 }]),
// ) as Record<ChannelId, ChannelThreshold>;
//
// type NotifyKey = "email" | "sms" | "webhook";
//
// const NOTIFY_CHANNELS: { key: NotifyKey; label: string; icon: LucideIcon; helper: string }[] = [
//   {
//     key: "email",
//     label: "Email",
//     icon: Mail,
//     helper: "Daily digest plus real-time critical alerts",
//   },
//   {
//     key: "sms",
//     label: "SMS",
//     icon: MessageSquare,
//     helper: "Critical anomalies only",
//   },
//   {
//     key: "webhook",
//     label: "Webhook",
//     icon: Webhook,
//     helper: "Push events to the incident-response channel",
//   },
// ];

export default function SettingsPage() {
  const router = useRouter();
  const meQuery = useMe();
  const isAdmin = meQuery.data?.user.role === "ADMIN";
  const isNonAdmin = !!meQuery.data && !isAdmin;

  // Settings is admin-only: a non-admin (including an admin demoted while on this page)
  // is sent to Overview instead of being left on a dead end.
  useEffect(() => {
    if (isNonAdmin) router.replace("/overview");
  }, [isNonAdmin, router]);
  const [tab, setTab] = useState<SettingsTab>("users");
  // const user = meQuery.data?.user; // only used by the disabled "Signed in" card below
  // const [thresholds, setThresholds] = useState(DEFAULT_THRESHOLDS);
  // const [notify, setNotify] = useState<Record<NotifyKey, boolean>>({
  //   email: true,
  //   sms: true,
  //   webhook: false,
  // });
  // const [saved, setSaved] = useState(false);
  //
  // function updateThreshold(id: ChannelId, field: keyof ChannelThreshold, value: number) {
  //   setThresholds((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  //   setSaved(false);
  // }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <h2 className="text-[22px] font-bold tracking-[-0.02em] text-foreground">Settings</h2>
          {isAdmin && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary-strong">
              <span className="size-1.5 shrink-0 rounded-full bg-primary" />
              Manager
            </span>
          )}
        </div>

        {/*
        "Save changes" belonged to the alert-thresholds / notification-channel forms below,
        disabled along with them.

        <Button size="sm" className="gap-1.5 text-xs" onClick={() => setSaved(true)}>
          <Save className="size-3.5" />
          Save changes
        </Button>
        */}
      </div>

      {/*
      {saved && (
        <div className="flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2 text-sm text-primary">
          <ShieldCheck className="size-4 shrink-0" />
          Preferences saved for this session.
        </div>
      )}
      */}

      {isAdmin ? (
        <Tabs value={tab} onValueChange={(value) => setTab(value as SettingsTab)} className="gap-4">
          {/* Pinned flush to the top border while the content scrolls under it; the negative `top` cancels <main>'s padding. */}
          <div className="sticky -top-4 z-20 -mx-4 bg-background px-4 py-2 sm:-top-6 sm:-mx-6 sm:px-6">
            <TabsList aria-label="Settings sections" className="h-auto! max-w-full justify-start overflow-x-auto rounded-[10px] p-1">
              {SETTINGS_TABS.map((option) => (
                <TabsTrigger
                  key={option.value}
                  value={option.value}
                  className="h-9 flex-none rounded-lg px-3.5 text-[13px] font-semibold text-muted-foreground data-active:bg-card max-[420px]:px-2.5"
                >
                  <option.icon className="size-4" />
                  {option.label}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>
          <TabsContent value="users">
            <UserManagementCard />
          </TabsContent>
          <TabsContent value="roles">
            <RolesCard />
          </TabsContent>
          <TabsContent value="channels">
            <ChannelConfigCard />
          </TabsContent>
          <TabsContent value="branding">
            <BrandingTab />
          </TabsContent>
          <TabsContent value="sla">
            <SlaTab />
          </TabsContent>
          <TabsContent value="weights">
            <WeightsTab />
          </TabsContent>
          <TabsContent value="matching">
            <MatchingTab />
          </TabsContent>
          <TabsContent value="targets">
            <TargetsTab />
          </TabsContent>
        </Tabs>
      ) : (
        <section className="space-y-4 rounded-2xl border border-border bg-card px-6 py-[22px] max-[620px]:p-[18px]">
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-10 w-full rounded-[10px]" />
          <Skeleton className="h-48 w-full" />
        </section>
      )}

      {/*
      Alert thresholds, Notification channels and Signed-in are disabled for now — the page is
      admin-only user management above. Kept here, commented out, in case they come back.

      <Card>
        <CardHeader>
          <CardTitle>Alert thresholds</CardTitle>
          <CardDescription>
            Per-channel limits that flag an anomaly, evaluated against the trailing 24-hour window for
            each platform.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-[1fr_repeat(2,minmax(0,140px))] items-center gap-x-4 gap-y-2 text-xs font-medium text-muted-foreground">
            <span>Channel</span>
            <span>Failure rate (%)</span>
            <span>Latency (ms)</span>
          </div>
          <Separator />
          {CHANNEL_LIST.map((channel) => (
            <div
              key={channel.id}
              className="grid grid-cols-[1fr_repeat(2,minmax(0,140px))] items-center gap-x-4 gap-y-2"
            >
              <div className="flex items-center gap-2 text-sm font-medium text-foreground">
                <span
                  className="size-2 shrink-0 rounded-full"
                  style={{ backgroundColor: channel.color }}
                />
                {channel.name}
              </div>
              <Input
                type="number"
                min={0}
                step={0.1}
                value={thresholds[channel.id].failureRatePct}
                onChange={(e) =>
                  updateThreshold(channel.id, "failureRatePct", Number(e.target.value))
                }
              />
              <Input
                type="number"
                min={0}
                step={50}
                value={thresholds[channel.id].latencyMs}
                onChange={(e) => updateThreshold(channel.id, "latencyMs", Number(e.target.value))}
              />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Notification channels</CardTitle>
            <CardDescription>
              Choose how reconciliation and threshold alerts reach the team.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {NOTIFY_CHANNELS.map(({ key, label, icon: Icon, helper }) => (
              <div
                key={key}
                className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="size-4 shrink-0 text-muted-foreground" />
                  <div>
                    <p className="text-sm font-medium text-foreground">{label}</p>
                    <p className="text-xs text-muted-foreground">{helper}</p>
                  </div>
                </div>
                <Switch
                  checked={notify[key]}
                  onCheckedChange={(checked) =>
                    setNotify((prev) => ({ ...prev, [key]: checked }))
                  }
                  aria-label={`Toggle ${label} notifications`}
                />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Signed in</CardTitle>
            <CardDescription>
              Your workspace identity for audit trails and report attribution.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary">
                {(user?.displayName ?? user?.username ?? "?").slice(0, 2).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-foreground">
                  {user?.displayName ?? user?.username ?? "Signed in"}
                </p>
                <p className="truncate text-xs text-muted-foreground">{user?.email}</p>
              </div>
              {user?.role && (
                <span className="ml-auto shrink-0 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {user.role === "ADMIN" ? "Admin" : "User"}
                </span>
              )}
            </div>
            <Separator />
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <AlertTriangle className="size-3.5 shrink-0" />
              <span>
                The Anomalies view is currently hidden from navigation pending review. Existing alert
                thresholds above still govern detection in the background.
              </span>
            </div>
          </CardContent>
        </Card>
      </div>
      */}
    </div>
  );
}
