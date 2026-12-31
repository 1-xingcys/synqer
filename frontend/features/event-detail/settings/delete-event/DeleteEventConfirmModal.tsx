"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/Dialog";
import { Spinner } from "@/components/ui/spinner";

/** Seconds the confirm button stays locked so the warning gets read. */
const CONFIRM_DELAY_SECONDS = 3;

interface DeleteEventConfirmModalProps {
  open: boolean;
  /** Delete request in flight */
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteEventConfirmModal({
  open,
  deleting,
  onCancel,
  onConfirm,
}: DeleteEventConfirmModalProps) {
  return (
    <Dialog isOpen={open} onClose={onCancel} className="w-auto">
      <ConfirmContent
        deleting={deleting}
        onCancel={onCancel}
        onConfirm={onConfirm}
      />
    </Dialog>
  );
}

/**
 * Only mounted while the modal is open, so the countdown starts over every
 * time the host reopens it.
 */
function ConfirmContent({
  deleting,
  onCancel,
  onConfirm,
}: Omit<DeleteEventConfirmModalProps, "open">) {
  const t = useTranslations();
  const [secondsLeft, setSecondsLeft] = useState(CONFIRM_DELAY_SECONDS);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setSecondsLeft((remaining) => {
        if (remaining <= 1) {
          window.clearInterval(intervalId);
          return 0;
        }
        return remaining - 1;
      });
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, []);

  const locked = secondsLeft > 0;

  return (
    <>
      <h3 className="text-lg font-semibold text-center">
        {t("hosted.settingsPage.deleteEventConfirm.title")}
      </h3>

      <p className="mt-3 text-sm text-center text-zinc-500 dark:text-zinc-400">
        {t("hosted.settingsPage.deleteEventConfirm.warning")}
      </p>

      <div className="mt-6 flex justify-center gap-3">
        {!deleting && (
          <Button variant="outline" onClick={onCancel}>
            {t("common.cancel")}
          </Button>
        )}
        <Button
          variant="destructive"
          onClick={onConfirm}
          disabled={locked || deleting}
        >
          {deleting ? (
            <Spinner size="sm" tone="current" />
          ) : locked ? (
            `${t("common.delete")} (${secondsLeft})`
          ) : (
            t("common.delete")
          )}
        </Button>
      </div>
    </>
  );
}
