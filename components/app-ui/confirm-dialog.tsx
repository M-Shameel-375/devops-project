"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { Modal } from "./modal";

export interface ConfirmRequest {
  title: string;
  description: string;
  confirmLabel: string;
  danger?: boolean;
  /** Asks for a reason that goes into the audit log. */
  reason?: "required" | "optional";
  onConfirm: (reason: string) => Promise<void> | void;
}

export function ConfirmDialog({ request, onClose }: { request: ConfirmRequest | null; onClose: () => void }) {
  const [shown, setShown] = useState(request);
  const [working, setWorking] = useState(false);
  const [reason, setReason] = useState("");

  // Keeps the text on screen while the dialog animates out.
  if (request && request !== shown) {
    setShown(request);
    setReason("");
  }

  const reasonMissing = shown?.reason === "required" && reason.trim().length < 3;

  async function confirm() {
    if (!shown || reasonMissing) return;

    setWorking(true);
    try {
      await shown.onConfirm(reason.trim());
      onClose();
    } finally {
      setWorking(false);
    }
  }

  return (
    <Modal
      description={shown?.description}
      footer={
        <>
          <Button disabled={working} onClick={onClose} type="button" variant="outline">
            Cancel
          </Button>
          <Button
            disabled={working || reasonMissing}
            onClick={() => void confirm()}
            type="button"
            variant={shown?.danger ? "destructive" : "default"}
          >
            {working && <Spinner />}
            {shown?.confirmLabel}
          </Button>
        </>
      }
      onClose={onClose}
      open={Boolean(request)}
      title={shown?.title ?? ""}
    >
      {shown?.reason && (
        <label className="grid gap-1.5 text-sm font-semibold">
          Reason{shown.reason === "optional" && " (optional)"}
          <textarea
            autoFocus
            className="w-full resize-y rounded-lg border border-(--line-strong) bg-(--surface) px-3 py-2.5 text-sm font-normal transition duration-150 outline-none placeholder:text-(--text-subtle) focus-visible:border-(--primary-solid) focus-visible:ring-4 focus-visible:ring-(--glow)"
            maxLength={500}
            onChange={(event) => setReason(event.target.value)}
            placeholder="This is saved in the audit log."
            rows={3}
            value={reason}
          />
        </label>
      )}
    </Modal>
  );
}
