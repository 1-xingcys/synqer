import { Diff, Minus, Plus } from "lucide-react";
import {
  VOTE_CELL_STYLES,
  type VoteCellState,
} from "@/components/event/voteCellStyles";
import { cn } from "@/lib/ui/utils";
import type { VoteMode } from "@/types/event";
import type { VoteChange } from "../logic/voteChange";

const ICONS = { added: Plus, removed: Minus, mixed: Diff };

interface VoteChangeMarkProps {
  change: VoteChange;
  state: VoteCellState;
  voteMode: VoteMode;
}

/** Marks an unsubmitted change. The parent cell must be positioned. */
export function VoteChangeMark({
  change,
  state,
  voteMode,
}: VoteChangeMarkProps) {
  if (change === "none") return null;
  const Icon = ICONS[change];

  return (
    <span
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute inset-0.5 z-20 rounded",
        state === "removed" && "border border-dashed",
        VOTE_CELL_STYLES[voteMode][state].mark,
      )}
    >
      <Icon className="absolute bottom-0 left-0 size-3" strokeWidth={3} />
    </span>
  );
}
