import type { Vote } from "@/lib/event/votes";
import { countAvailable } from "./countAvailable";

/** Whether someone who has to be there cannot make every one of the slots. */
export function isMissingRequired(
  slotIds: string[],
  votesBySlot: Record<string, Vote[]>,
  required: ReadonlySet<string>,
): boolean {
  return (
    slotIds.length > 0 &&
    countAvailable(slotIds, votesBySlot, required) < required.size
  );
}
