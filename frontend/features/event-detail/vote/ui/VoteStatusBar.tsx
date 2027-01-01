"use client";

import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { EventSlotUnit, VoteMode } from "@/types/event";
import { getVoteStatus, type VoteStatus } from "../logic/voteStatus";
import type { CommitFeedback } from "../types";
import { ConfirmVoteButton } from "./ConfirmVoteButton";
import { MarkAllAvailableButton } from "./MarkAllAvailableButton";
import { StatusBarFrame, type StatusBarTone } from "./StatusBarFrame";

/** Long enough to swallow the second click of a double click. */
const COMMIT_GUARD_MS = 500;

interface VoteStatusBarProps {
  slotUnit: EventSlotUnit;
  voteMode: VoteMode;
  hasStagedVoteDraft: boolean;
  hasCommittedVote: boolean;
  isCommitting: boolean;
  commitFeedback: CommitFeedback;
  hasSaveFailed: boolean;
  onCommit: () => void;
  onMarkAllAvailable: () => void;
  isMarkingAllAvailable: boolean;
  hasUnseenPages?: boolean;
}

/** The line above the grid: where the vote stands, and what to do next. */
export function VoteStatusBar({
  slotUnit,
  voteMode,
  hasStagedVoteDraft,
  hasCommittedVote,
  isCommitting,
  commitFeedback,
  hasSaveFailed,
  onCommit,
  onMarkAllAvailable,
  isMarkingAllAvailable,
  hasUnseenPages = false,
}: VoteStatusBarProps) {
  const t = useTranslations("joined");
  const status = getVoteStatus({
    commitFeedback,
    isCommitting,
    hasStagedVoteDraft,
    hasCommittedVote,
    voteMode,
    isMarkingAllAvailable,
    hasSaveFailed,
  });

  // Kept while the bar closes, so it does not empty first.
  const [shownStatus, setShownStatus] = useState(status);
  if (status !== "none" && status !== shownStatus) setShownStatus(status);

  // The confirm button takes the place of the one that marks all available.
  const markedAllAtRef = useRef(-Infinity);
  const handleMarkAllAvailable = () => {
    markedAllAtRef.current = performance.now();
    onMarkAllAvailable();
  };
  const handleCommit = () => {
    if (performance.now() - markedAllAtRef.current < COMMIT_GUARD_MS) return;
    onCommit();
  };

  const hasFailed = commitFeedback === "error";
  const saveFailure = {
    tone: "error" as const,
    message: t("voteSaveFailed"),
  };
  const contents: Record<
    Exclude<VoteStatus, "none">,
    { tone: StatusBarTone; message: string; action?: ReactNode }
  > = {
    committed: { tone: "success", message: t("voteCommitSuccess") },
    staged: {
      tone: hasFailed ? "error" : "info",
      message: t(hasFailed ? "voteCommitFailed" : "stagedVotePending"),
      ...(hasSaveFailed && saveFailure),
      action: (
        <ConfirmVoteButton
          isCommitting={isCommitting}
          hasFailed={hasFailed}
          onClick={handleCommit}
          hasUnseenPages={hasUnseenPages}
        />
      ),
    },
    allAvailablePrompt: {
      tone: "neutral",
      message: t("allAvailablePrompt.question", { unit: slotUnit }),
      ...(hasSaveFailed && saveFailure),
      action: <MarkAllAvailableButton onClick={handleMarkAllAvailable} />,
    },
    saveFailed: saveFailure,
  };
  const content = shownStatus === "none" ? null : contents[shownStatus];

  return (
    <div aria-live="polite" className="pt-2">
      <StatusBarFrame
        isOpen={status !== "none"}
        tone={content?.tone ?? "neutral"}
        message={content?.message ?? ""}
        action={
          content?.action && (
            <div
              key={shownStatus}
              className="shrink-0 animate-in fade-in slide-in-from-right-3 duration-500 motion-reduce:animate-none"
            >
              {content.action}
            </div>
          )
        }
      />
    </div>
  );
}
