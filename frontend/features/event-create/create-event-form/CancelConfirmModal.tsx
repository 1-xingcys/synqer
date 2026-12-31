"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/Dialog";
import { useFormStateContext } from "./CreateEventFormContext";

export function CancelConfirmModal() {
  const t = useTranslations();
  const {
    state: { showCancelConfirm },
    actions: { cancelConfirmCancel, confirmCancel },
  } = useFormStateContext();

  return (
    <Dialog isOpen={showCancelConfirm} onClose={cancelConfirmCancel}>
      <div className="flex items-start gap-4">
        <div className="flex-1">
          <h3 className="text-lg font-semibold text-foreground">
            {t("createEvent.cancelConfirm.title")}
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            {t("createEvent.cancelConfirm.description")}
          </p>
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-3">
        <Button variant="outline" onClick={cancelConfirmCancel}>
          {t("createEvent.cancelConfirm.keepEditing")}
        </Button>
        <Button variant="destructive" onClick={() => void confirmCancel()}>
          {t("createEvent.cancelConfirm.discard")}
        </Button>
      </div>
    </Dialog>
  );
}
