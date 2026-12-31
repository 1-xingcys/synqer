"use client";

import { useLocale, useTranslations } from "next-intl";
import { VOTE_CELL_STYLES } from "@/features/time-grid/voting-grid/voteCellStyles";
import {
  formatWeekdayLabel,
  SUNDAY_FIRST_WEEKDAYS,
} from "@/lib/event/event-time";
import { cn } from "@/lib/ui/utils";
import { VoteMode } from "@/types/event";

/** Two demo weeks, days 1 to 14, every day but Wednesday a candidate. */
const PREVIEW_DAYS = Array.from({ length: 14 }, (_, index) => index + 1);
const CANDIDATE_DAYS = new Set([1, 2, 3, 5, 6, 7, 8, 9, 10, 12, 13, 14]);
/** Stated once as availability; the unavailable mode paints the rest. */
const AVAILABLE_DAYS = new Set([1, 6, 7, 8, 13, 14]);

/** What an all-day event looks like to vote on. Display only. */
export function DayDefaultPreview({ voteMode }: { voteMode: VoteMode }) {
  const t = useTranslations("eventPreference.gridDefault");
  const locale = useLocale();
  const isAvailableMode = voteMode === VoteMode.AVAILABLE;

  return (
    <div className="space-y-1">
      <p className="text-xs text-muted-foreground">{t("previewLabel")}</p>
      <div
        role="img"
        aria-label={t("dayPreviewAria")}
        className="pointer-events-none grid select-none grid-cols-7 rounded-lg border border-gray-200 bg-white p-2 dark:border-zinc-800 dark:bg-zinc-900 sm:p-4"
      >
        {SUNDAY_FIRST_WEEKDAYS.map((weekday) => (
          <span
            key={weekday}
            className="flex h-9 items-center justify-center text-xs text-muted-foreground"
          >
            {formatWeekdayLabel(
              weekday,
              locale,
              locale.startsWith("zh") ? "narrow" : "short",
            )}
          </span>
        ))}
        {PREVIEW_DAYS.map((day) => {
          const isCandidate = CANDIDATE_DAYS.has(day);
          const isVoted =
            isCandidate && AVAILABLE_DAYS.has(day) === isAvailableMode;
          return (
            // Shorter on phones, where the form is narrower than the vote page.
            <div key={day} className="h-11 p-0.5 sm:h-14">
              <span
                className={cn(
                  "flex size-full items-center justify-center rounded-md text-sm transition-colors duration-300 ease-out motion-reduce:transition-none",
                  isCandidate
                    ? [
                        "border border-gray-200 font-medium dark:border-zinc-700",
                        VOTE_CELL_STYLES[voteMode][
                          isVoted ? "committed" : "none"
                        ].fill,
                        isVoted && "text-white",
                      ]
                    : "text-muted-foreground opacity-40",
                )}
              >
                {day}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
