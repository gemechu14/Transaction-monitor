"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { ReasonField } from "@/components/integration/reason-field";
import { DialogIcon } from "@/components/settings/user-management-card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useDeleteApi } from "@/hooks";
import { AuthApiError } from "@/lib/api/auth-client";
import { checkReason } from "@/lib/validation/reason";
import type { CatalogApi } from "@/types/integration";

/** Confirms deleting an API. The manager's delete applies at once; a member's goes to the manager. */
export function DeleteApiDialog({ api, needsApproval, onClose }: { api: CatalogApi; needsApproval: boolean; onClose: () => void }) {
  const router = useRouter();
  const remove = useDeleteApi();
  const [error, setError] = useState<string | null>(null);
  const [reason, setReason] = useState("");

  async function confirm() {
    const why = checkReason(reason);
    if ("error" in why) return setError(why.error);
    try {
      const result = await remove.mutateAsync({ id: api.id, reason: why.reason });
      if (result.pending) {
        toast.success("Sent to the manager for approval", { description: `${api.name} stays in the catalog until they approve.` });
        onClose();
        return;
      }
      toast.success(`${api.name} deleted`);
      router.push("/api-catalog");
    } catch (err) {
      setError(err instanceof AuthApiError ? err.message : "That didn't work. Please try again.");
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-[460px] rounded-2xl ring-border">
        <DialogHeader className="flex-row items-start gap-3 p-6 pb-0">
          <DialogIcon>
            <Trash2 className="size-4" />
          </DialogIcon>
          <div className="space-y-1">
            <DialogTitle className="text-base font-semibold">
              Delete {api.name} {api.version}?
            </DialogTitle>
            <DialogDescription className="text-[13px]">
              {needsApproval
                ? "The manager reviews this first. Until they approve, the API and its endpoints stay as they are."
                : "The API and its endpoints leave the catalog. Requests that covered it keep their history."}
            </DialogDescription>
          </div>
        </DialogHeader>
        <div className="px-6 pt-4">
          <ReasonField
            value={reason}
            onChange={(v) => {
              setReason(v);
              setError(null);
            }}
            hint={needsApproval ? "The manager reads this before deciding." : "Kept in the API's history after it is gone."}
          />
        </div>
        {error && (
          <div className="px-6 pt-3">
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          </div>
        )}
        <DialogFooter className="p-6 pt-4">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="destructive" disabled={remove.isPending} onClick={() => void confirm()}>
            {remove.isPending ? <Loader2 className="animate-spin" /> : <Trash2 data-icon="inline-start" />}
            {needsApproval ? "Ask to delete" : "Delete"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
