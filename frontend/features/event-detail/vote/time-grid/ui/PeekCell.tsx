"use client";

import { VOTE_CELL_STYLES } from "@/components/event/voteCellStyles";
import type { VoteMode } from "@/types/event";
import { getVoteCellState } from "../../logic/voteChange";
import { VoteChangeMark } from "../../ui/VoteChangeMark";
import type { SlotMatrixCell } from "../logic/slotMatrixRows";

interface PeekCellProps {
  cell: SlotMatrixCell;
  voteMode: VoteMode;
}

/** Looks like a cell, but has none of the attributes that a drag looks for. */
export function PeekCell({ cell, voteMode }: PeekCellProps) {
  const state = getVoteCellState(cell);

  return (
    <div
      className={`relative border-b border-gray-100 dark:border-zinc-800 ${VOTE_CELL_STYLES[voteMode][state].fill}`}
      style={{ height: "var(--slot-height)" }}
    >
      <VoteChangeMark change={cell.change} state={state} voteMode={voteMode} />
    </div>
  );
}
