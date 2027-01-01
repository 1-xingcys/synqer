import type { VoteCellState } from "@/components/event/voteCellStyles";

/** How a cell's unsubmitted answer differs from the last submitted one. */
export type VoteChange = "none" | "added" | "removed" | "mixed";

export function getVoteChange(
  slotIds: readonly string[],
  selection: ReadonlySet<string>,
  committedSelection: ReadonlySet<string>,
): VoteChange {
  let added = false;
  let removed = false;
  for (const slotId of slotIds) {
    const isSelected = selection.has(slotId);
    if (isSelected === committedSelection.has(slotId)) continue;
    if (isSelected) added = true;
    else removed = true;
  }

  if (added && removed) return "mixed";
  if (added) return "added";
  return removed ? "removed" : "none";
}

export function getVoteCellState({
  isSelected,
  isPartiallySelected = false,
  change,
}: {
  isSelected: boolean;
  isPartiallySelected?: boolean;
  change: VoteChange;
}): VoteCellState {
  if (isSelected) return change === "none" ? "committed" : "staged";
  if (isPartiallySelected) return "partial";
  return change === "none" ? "none" : "removed";
}
