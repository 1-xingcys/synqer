"use client";

import { useTranslations } from "next-intl";

interface UnseenPageActionsProps {
  isNext: boolean;
  onShowPage: () => void;
  onCommit: () => void;
}

/** Leads to a page not seen yet. Submitting without it stays possible. */
export function UnseenPageActions({
  isNext,
  onShowPage,
  onCommit,
}: UnseenPageActionsProps) {
  const t = useTranslations("joined.voteProgress.unseen");

  return (
    <div className="flex items-center gap-1 sm:gap-2">
      <button
        type="button"
        onClick={onCommit}
        className="rounded-lg px-2 py-1.5 font-medium underline underline-offset-2 transition-colors hover:bg-sky-100 dark:hover:bg-sky-900/40"
      >
        {t("submitAnyway")}
      </button>
      <button
        type="button"
        onClick={onShowPage}
        className="rounded-lg bg-sky-600 px-3 py-1.5 font-medium text-white transition-colors hover:bg-sky-700"
      >
        {t(isNext ? "showNext" : "showSkipped")}
      </button>
    </div>
  );
}
