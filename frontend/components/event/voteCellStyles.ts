import { VoteMode } from "@/types/event";

export type VoteCellState =
  | "none"
  | "partial"
  | "staged"
  | "removed"
  | "committed";

interface VoteCellStyle {
  fill: string;
  /** Colours of the mark on a cell with unsubmitted changes. */
  mark: string;
}

const NONE: VoteCellStyle = {
  fill: "bg-white dark:bg-zinc-900",
  mark: "",
};

/** Colours shared by the time grid and the all-day calendar. */
export const VOTE_CELL_STYLES: Record<
  VoteMode,
  Record<VoteCellState, VoteCellStyle>
> = {
  [VoteMode.AVAILABLE]: {
    none: NONE,
    partial: {
      fill: "bg-emerald-200 dark:bg-emerald-700",
      mark: "text-emerald-900 dark:text-emerald-50",
    },
    staged: {
      fill: "bg-emerald-300 dark:bg-emerald-400",
      mark: "text-emerald-900 dark:text-emerald-950",
    },
    removed: {
      fill: "bg-emerald-50 dark:bg-emerald-950/40",
      mark: "border-emerald-500 text-emerald-700 dark:border-emerald-500 dark:text-emerald-300",
    },
    committed: {
      fill: "bg-emerald-500 dark:bg-emerald-600",
      mark: "",
    },
  },
  [VoteMode.UNAVAILABLE]: {
    none: NONE,
    partial: {
      fill: "bg-rose-200 dark:bg-rose-800",
      mark: "text-rose-900 dark:text-rose-50",
    },
    staged: {
      fill: "bg-rose-300 dark:bg-rose-400",
      mark: "text-rose-900 dark:text-rose-950",
    },
    removed: {
      fill: "bg-rose-50 dark:bg-rose-950/40",
      mark: "border-rose-500 text-rose-700 dark:border-rose-500 dark:text-rose-300",
    },
    committed: {
      fill: "bg-rose-500 dark:bg-rose-500",
      mark: "",
    },
  },
};
