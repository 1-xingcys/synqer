import { cn } from "@/lib/ui/utils";
import type { ConfirmationState, ResultsAvailabilityMode } from "../types";
import { CONFIRMATION_STYLES } from "./confirmationStyles";
import { getHeatmapClasses } from "./HeatMapLegend";

interface ResultsPeekCellProps {
  count: number;
  maxCount: number;
  mode: ResultsAvailabilityMode;
  isMissingRequired: boolean;
  confirmationState: ConfirmationState;
}

/** A cell of the next page. It only shows, as a tap there turns the page. */
export function ResultsPeekCell({
  count,
  maxCount,
  mode,
  isMissingRequired,
  confirmationState,
}: ResultsPeekCellProps) {
  const heat = getHeatmapClasses(count, maxCount, mode, isMissingRequired);
  const highlight =
    confirmationState === "none"
      ? null
      : CONFIRMATION_STYLES[confirmationState];

  return (
    <div
      className={cn(
        "relative flex h-10 items-center justify-center border-b border-gray-100 text-xs font-semibold sm:h-11 sm:text-sm dark:border-zinc-800",
        heat.bg,
        highlight?.text ?? heat.text,
      )}
    >
      {highlight && (
        <span
          className={cn(
            "absolute inset-0 border-l-2",
            highlight.border,
            highlight.borderStyle,
            highlight.fill,
          )}
        />
      )}
      {count > 0 && <span className="relative">{count}</span>}
    </div>
  );
}
