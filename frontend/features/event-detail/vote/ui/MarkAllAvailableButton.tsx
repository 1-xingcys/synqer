"use client";

import { useTranslations } from "next-intl";

interface MarkAllAvailableButtonProps {
  onClick: () => void;
}

/** For someone marking unavailable times who has none to mark. */
export function MarkAllAvailableButton({
  onClick,
}: MarkAllAvailableButtonProps) {
  const t = useTranslations("joined.allAvailablePrompt");

  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium text-zinc-700 transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-200 dark:hover:bg-zinc-700"
    >
      {t("action")}
    </button>
  );
}
