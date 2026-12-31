"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/Dialog";
import { VoteNoticeFlexPreview } from "./VoteNoticeFlexPreview";

interface VoteNoticeInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Explains the vote notice by showing it.
 *
 * The setting reads as a plain switch, but what it commits the host to is a
 * message appearing in someone else's chat — worth seeing before turning on.
 */
export function VoteNoticeInfoModal({
  isOpen,
  onClose,
}: VoteNoticeInfoModalProps) {
  const t = useTranslations("eventPreference.voteNotice.modal");

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      className="max-w-[19rem] p-4 sm:max-w-md sm:p-6"
    >
      <h3 className="text-sm font-semibold text-foreground sm:text-lg">
        {t("title")}
      </h3>
      <p className="mt-2 text-xs text-muted-foreground sm:mt-3 sm:text-sm">
        {t("intro")}
      </p>

      <div className="mt-3 sm:mt-4">
        <VoteNoticeFlexPreview />
      </div>

      <div className="mt-4 flex justify-end sm:mt-6">
        <Button
          type="button"
          size="sm"
          className="sm:h-9 sm:px-4 sm:py-2"
          onClick={onClose}
        >
          {t("close")}
        </Button>
      </div>
    </Dialog>
  );
}
