"use client";

import { toast } from "sonner";
import { BellRing } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useNotifications, useSetNotificationEmails } from "@/hooks";

/** On Profile: whether notifications are emailed too. The bell keeps working either way. */
export function NotificationSettings() {
  const query = useNotifications();
  const save = useSetNotificationEmails();
  const email = query.data?.email;
  if (!email) return null;

  return (
    <Card>
      <CardContent className="space-y-3 pt-2">
        <div className="flex items-center gap-2">
          <BellRing className="size-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Notifications</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          New requests, assignments, stage moves, comments and approvals that concern you show under the bell.
        </p>
        <Label className="flex items-center gap-3 text-sm font-normal text-foreground">
          <Switch
            checked={email.on}
            disabled={save.isPending}
            onCheckedChange={(on) =>
              save.mutate(on, {
                onSuccess: () => toast.success(on ? "You'll get emails too" : "Emails are off; the bell keeps working"),
                onError: () => toast.error("That didn't save. Please try again."),
              })
            }
          />
          Email me too
        </Label>
        {!email.available && (
          <p className="text-xs text-muted-foreground">Emails aren&apos;t set up on the server yet, so for now everything shows under the bell only.</p>
        )}
      </CardContent>
    </Card>
  );
}
