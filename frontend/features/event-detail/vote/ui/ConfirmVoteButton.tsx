"use client";

import { Loader2 } from "lucide-react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/ui/utils";

interface ConfirmVoteButtonProps {
  isCommitting: boolean;
  hasFailed: boolean;
  onClick: () => void;
}

export function ConfirmVoteButton({
  isCommitting,
  hasFailed,
  onClick,
}: ConfirmVoteButtonProps) {
  const t = useTranslations("joined");

  // Unsent cell edits deliberately do not disable this. The commit shares a
  // mutation scope with the patches, so it already runs after every one of
  // them — while "a patch is pending" now also covers one merely queued behind
  // another, which React Query resumes only once the document is focused and
  // online. Gating the button on that left it dead after a visibility blip
  // mid-tap.
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isCommitting}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
        hasFailed
          ? "bg-rose-600 text-white hover:bg-rose-700"
          : "bg-sky-600 text-white hover:bg-sky-700",
      )}
    >
      {isCommitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
      {isCommitting ? t("confirmingVote") : t("confirmVote")}
    </button>
  );
}
