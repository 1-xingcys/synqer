import { useTranslations } from "next-intl";
import { AlertCircle, Star } from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import type { Participant } from "@/lib/event/votes";
import { cn } from "@/lib/ui/utils";
import { CheckRow } from "./CheckRow";

interface ParticipantRowProps {
  participant: Participant;
  isSelected: boolean;
  isRequired: boolean;
  onToggleSelected: () => void;
  onToggleRequired: () => void;
}

export function ParticipantRow({
  participant: { displayName, pictureUrl, hasVoted },
  isSelected,
  isRequired,
  onToggleSelected,
  onToggleRequired,
}: ParticipantRowProps) {
  const t = useTranslations("joined.results");

  return (
    <div className="flex items-center">
      <CheckRow
        state={isSelected ? "checked" : "unchecked"}
        onToggle={onToggleSelected}
        className="min-w-0 flex-1"
      >
        <UserAvatar
          name={displayName}
          pictureUrl={pictureUrl}
          className={cn("size-7", !isSelected && "opacity-50")}
          fallbackClassName="bg-linear-to-br from-gray-200 to-gray-300 dark:from-zinc-600 dark:to-zinc-700 text-xs font-semibold text-gray-600 dark:text-zinc-300"
        />
        <span
          className={cn(
            "truncate text-sm",
            isSelected
              ? "text-zinc-900 dark:text-zinc-100"
              : "text-zinc-400 dark:text-zinc-500",
          )}
        >
          {displayName}
        </span>
        {!hasVoted && (
          <span className="ml-auto inline-flex shrink-0 items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400">
            <AlertCircle className="size-3.5" />
            {t("notVoted")}
          </span>
        )}
      </CheckRow>
      {/* Requiring someone who has not voted would rule out every time. */}
      {hasVoted && (
        <button
          onClick={onToggleRequired}
          aria-pressed={isRequired}
          aria-label={t("requireParticipant", { name: displayName })}
          className={cn(
            "flex size-11 shrink-0 items-center justify-center rounded-lg transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-700/50",
            isRequired
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-zinc-300 dark:text-zinc-600",
          )}
        >
          <Star
            className={cn("size-5", isRequired && "fill-current")}
            aria-hidden
          />
        </button>
      )}
    </div>
  );
}
