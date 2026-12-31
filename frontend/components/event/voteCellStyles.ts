import { VoteMode } from "@/types/event";

export type VoteCellState = "none" | "partial" | "staged" | "committed";

interface VoteCellStyle {
  fill: string;
}

const NONE: VoteCellStyle = {
  fill: "bg-white dark:bg-zinc-900",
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
    },
    staged: {
      fill: "bg-emerald-300 dark:bg-emerald-400",
    },
    committed: {
      fill: "bg-emerald-500 dark:bg-emerald-600",
    },
  },
  [VoteMode.UNAVAILABLE]: {
    none: NONE,
    partial: {
      fill: "bg-rose-200 dark:bg-rose-800",
    },
    staged: {
      fill: "bg-rose-300 dark:bg-rose-400",
    },
    committed: {
      fill: "bg-rose-500 dark:bg-rose-500",
    },
  },
};
