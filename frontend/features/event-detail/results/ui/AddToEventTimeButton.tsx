"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { AlertTriangle, Loader2, Plus } from "lucide-react";

interface AddToEventTimeButtonProps {
  isVotingPhase: boolean;
  onAdd: () => Promise<void>;
}

export function AddToEventTimeButton({
  isVotingPhase,
  onAdd,
}: AddToEventTimeButtonProps) {
  const t = useTranslations("hosted");
  const [isAdding, setIsAdding] = useState(false);

  const handleAdd = async () => {
    setIsAdding(true);
    try {
      await onAdd();
    } finally {
      setIsAdding(false);
    }
  };

  return (
    <>
      <button
        onClick={() => void handleAdd()}
        disabled={isAdding}
        className="w-full py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isAdding ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : (
          <Plus className="w-4 h-4" />
        )}
        {isAdding ? t("addToEventTime.adding") : t("addToEventTime.button")}
      </button>
      {isVotingPhase && (
        <p className="text-xs text-amber-600 dark:text-amber-400 text-center flex items-center justify-center gap-1">
          <AlertTriangle className="w-3 h-3" />
          {t("addToEventTime.votingHint")}
        </p>
      )}
    </>
  );
}
