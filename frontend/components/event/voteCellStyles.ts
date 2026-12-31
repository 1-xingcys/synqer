import { VoteMode } from "@/types/event";

export type VoteCellState = "none" | "partial" | "staged" | "committed";

interface VoteCellStyle {
  fill: string;
  /** Vote-count badge. */
  badge: string;
}

const NONE: VoteCellStyle = {
  fill: "bg-white dark:bg-zinc-900",
  badge: "bg-gray-100 dark:bg-zinc-800 text-gray-500 dark:text-zinc-400",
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
      badge: "bg-emerald-400 dark:bg-emerald-600 text-white",
    },
    staged: {
      fill: "bg-emerald-300 dark:bg-emerald-400",
      badge: "bg-emerald-400 dark:bg-emerald-500 text-white",
    },
    committed: {
      fill: "bg-emerald-500 dark:bg-emerald-600",
      badge: "bg-emerald-600 dark:bg-emerald-700 text-white",
    },
  },
  [VoteMode.UNAVAILABLE]: {
    none: NONE,
    partial: {
      fill: "bg-rose-200 dark:bg-rose-800",
      badge: "bg-rose-400 dark:bg-rose-600 text-white",
    },
    staged: {
      fill: "bg-rose-300 dark:bg-rose-400",
      badge: "bg-rose-400 dark:bg-rose-500 text-white",
    },
    committed: {
      fill: "bg-rose-500 dark:bg-rose-500",
      badge: "bg-rose-600 dark:bg-rose-700 text-white",
    },
  },
};
