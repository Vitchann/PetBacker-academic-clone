"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, useAction } from "@/frontend/lib/api";
import { Dialog, useToast } from "./overlays";
import { Button, Notice } from "./ui";

/** UC-16 for a submitted request; a draft that was never sent is simply discarded. */
export function CancelRequestButton({ requestId, isDraft, className }: { requestId: string; isDraft?: boolean; className?: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const { run, pending, error } = useAction();
  const label = isDraft ? "Discard draft" : "Cancel request";
  return (
    <>
      <Button variant="danger" className={className} onClick={() => setOpen(true)}>
        {label}
      </Button>
      <Dialog open={open} onClose={() => setOpen(false)} title={isDraft ? "Discard this draft?" : "Cancel this request?"}>
        <p className="text-muted">{isDraft ? "The information you entered will be deleted." : "Backers can no longer quote or message you about it. You cannot reopen a cancelled request."}</p>
        {error && <Notice tone="error" className="mt-4">{error}</Notice>}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="quiet" onClick={() => setOpen(false)}>
            Keep {isDraft ? "draft" : "request"}
          </Button>
          <Button
            variant="danger"
            pending={pending}
            onClick={() =>
              run(
                () => (isDraft ? api("DELETE", `/requests/${requestId}`) : api("POST", `/requests/${requestId}/cancel`)),
                () => {
                  toast(isDraft ? "Draft discarded" : "Request cancelled");
                  setOpen(false);
                  router.refresh();
                },
              )
            }
          >
            {label}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
