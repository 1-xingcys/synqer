"use client";

import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { EventSlotUnit, VoteMode } from "@/types/event";
import { getVoteStatus, type VoteStatus } from "../logic/voteStatus";
import type { CommitFeedback } from "../types";
import { ConfirmVoteButton } from "./ConfirmVoteButton";
import { MarkAllAvailableButton } from "./MarkAllAvailableButton";
import { UnseenPageActions } from "./UnseenPageActions";
import { StatusBarFrame, type StatusBarTone } from "./StatusBarFrame";

/** Clicks closer together than this belong to one burst. */
const REPEATED_CLICK_MS = 500;

interface UnseenPagePrompt {
  isNext: boolean;
  onShow: () => void;
}

interface StatusBarContent {
  tone: StatusBarTone;
  message: string;
  detail?: string;
  action?: ReactNode;
}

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
  /** A page to lead to before the vote is confirmed. */
  unseenPagePrompt?: UnseenPagePrompt | null;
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
  unseenPagePrompt = null,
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

  // The confirm button can take the place of the one being clicked, so it only
  // counts after a pause. Every click restarts the wait.
  const lastClickAtRef = useRef(-Infinity);
  const isRepeatedClick = () =>
    performance.now() - lastClickAtRef.current < REPEATED_CLICK_MS;
  const recordClick = () => {
    lastClickAtRef.current = performance.now();
  };
  const handleMarkAllAvailable = () => {
    recordClick();
    onMarkAllAvailable();
  };
  const handleShowUnseenPage = () => {
    recordClick();
    unseenPagePrompt?.onShow();
  };
  const handleCommit = () => {
    const isRepeated = isRepeatedClick();
    recordClick();
    if (!isRepeated) onCommit();
  };

  const hasFailed = commitFeedback === "error";
  const saveFailure: StatusBarContent = {
    tone: "error",
    message: t("voteSaveFailed"),
  };
  const isLeadingToPage =
    unseenPagePrompt !== null && !isCommitting && !hasFailed;
  const step = isLeadingToPage ? "unseen" : "confirm";

  // A failed commit matters more than a change that was not saved.
  let stagedContent: StatusBarContent = {
    tone: "info",
    message: t(`voteProgress.${step}.title`),
    detail: t(`voteProgress.${step}.detail`),
  };
  if (hasFailed) {
    stagedContent = { tone: "error", message: t("voteCommitFailed") };
  } else if (hasSaveFailed) {
    stagedContent = saveFailure;
  }

  const contents: Record<Exclude<VoteStatus, "none">, StatusBarContent> = {
    committed: { tone: "success", message: t("voteCommitSuccess") },
    staged: {
      ...stagedContent,
      action: isLeadingToPage ? (
        <UnseenPageActions
          isNext={unseenPagePrompt.isNext}
          onShowPage={handleShowUnseenPage}
          onCommit={handleCommit}
        />
      ) : (
        <ConfirmVoteButton
          isCommitting={isCommitting}
          hasFailed={hasFailed}
          onClick={handleCommit}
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
        detail={content?.detail}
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
