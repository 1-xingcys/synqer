"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/Dialog";
import { Spinner } from "@/components/ui/spinner";

interface ClearDeadlineConfirmModalProps {
  open: boolean;
  /** Clear request in flight */
  saving: boolean;
  /** Message shown when clearing fails; on success the parent closes the modal */
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ClearDeadlineConfirmModal({
  open,
  saving,
  error,
  onCancel,
  onConfirm,
}: ClearDeadlineConfirmModalProps) {
  const t = useTranslations();

  return (
    <Dialog isOpen={open} onClose={onCancel} className="w-auto">
      <h3 className="text-lg font-semibold text-center">
        {t("hosted.settingsPage.clearDeadlineConfirm.title")}
      </h3>

      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}

      <div className="mt-6 flex justify-center gap-3">
        {!saving && (
          <Button variant="outline" onClick={onCancel}>
            {t("hosted.settingsPage.clearDeadlineConfirm.keep")}
          </Button>
        )}
        <Button onClick={onConfirm} disabled={saving} autoFocus>
          {saving ? (
            <Spinner size="sm" tone="current" className="mr-2" />
          ) : (
            t("hosted.settingsPage.clearDeadlineConfirm.confirm")
          )}
        </Button>
      </div>
    </Dialog>
  );
}
