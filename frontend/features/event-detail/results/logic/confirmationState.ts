import type { ConfirmationState } from "../types";

export interface EventTimeSelection {
  committed?: Set<string>;
  /** The host's draft, or null when there is none. */
  staged?: Set<string> | null;
  /** What was committed when the draft started. */
  baseline?: Set<string> | null;
}

/** How a cell covering `slotIds` relates to the event time the host picked. */
export function confirmationState(
  slotIds: string[],
  { committed, staged, baseline }: EventTimeSelection,
): ConfirmationState {
  const isCommitted = slotIds.some((id) => committed?.has(id));
  if (!staged) return isCommitted ? "committed" : "none";

  const inBaseline = slotIds.some((id) => baseline?.has(id));
  if (!inBaseline && slotIds.some((id) => staged.has(id))) return "staged-add";
  if (slotIds.some((id) => baseline?.has(id) && !staged.has(id))) {
    return "staged-remove";
  }
  return isCommitted || inBaseline ? "committed" : "none";
}
