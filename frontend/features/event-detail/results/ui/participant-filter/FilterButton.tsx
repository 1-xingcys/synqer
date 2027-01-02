import type { Ref } from "react";
import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import type { Participant } from "@/lib/event/votes";
import type { ParticipantFilterValue } from "../../logic/participantFilter";

interface FilterButtonProps {
  ref?: Ref<HTMLButtonElement>;
  participants: Participant[];
  value: ParticipantFilterValue;
  isOpen: boolean;
  onToggle: () => void;
}

/** Says who is shown, with a star when some of them have to be there. */
export function FilterButton({
  ref,
  participants,
  value: { selected, required },
  isOpen,
  onToggle,
}: FilterButtonProps) {
  const t = useTranslations("joined.results");
  const allSelected = selected.size === participants.length;
  const noneSelected = selected.size === 0;
  const requiredCount = required.size;
  const isFiltering = (!allSelected && !noneSelected) || requiredCount > 0;

  const getLabel = () => {
    if (allSelected) return t("allParticipants");
    if (noneSelected) return t("noParticipants");
    if (selected.size === 1) {
      const only = participants.find(({ userId }) => selected.has(userId));
      return only?.displayName ?? t("oneParticipant");
    }
    return t("participantsSelected", { count: selected.size });
  };

  return (
    <button
      ref={ref}
      onClick={onToggle}
      className={`
        flex items-center gap-2 px-3 py-2 text-sm font-medium rounded-lg
        border transition-all
        ${
          isOpen
            ? "bg-blue-50 dark:bg-blue-900/20 border-blue-300 dark:border-blue-700 text-blue-700 dark:text-blue-300"
            : isFiltering
              ? "bg-emerald-50 dark:bg-emerald-900/20 border-emerald-300 dark:border-emerald-700 text-emerald-700 dark:text-emerald-300"
              : "bg-white dark:bg-zinc-800 border-gray-200 dark:border-zinc-700 text-zinc-700 dark:text-zinc-300 hover:bg-gray-50 dark:hover:bg-zinc-700"
        }
      `}
    >
      {/* Filter Icon */}
      <svg
        className="w-4 h-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
        />
      </svg>
      <span className="max-w-[120px] sm:max-w-[180px] truncate">
        {getLabel()}
      </span>
      {requiredCount > 0 && (
        <Star
          className="size-4 shrink-0 fill-current text-emerald-600 dark:text-emerald-400"
          role="img"
          aria-label={t("requiredCount", { count: requiredCount })}
        />
      )}
      {/* Chevron */}
      <svg
        className={`w-4 h-4 transition-transform ${isOpen ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M19 9l-7 7-7-7"
        />
      </svg>
    </button>
  );
}
