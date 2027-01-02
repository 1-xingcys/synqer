"use client";

import { useState, useRef, useEffect, type Ref } from "react";
import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import type { Participant } from "@/lib/event/votes";
import type { EventSlotUnit } from "@/types/event";
import { Z_INDEX } from "@/lib/ui/zIndex";
import {
  isSameFilter,
  toggleAll,
  toggleRequired,
  toggleSelected,
  type ParticipantFilterValue,
} from "../../logic/participantFilter";
import { CheckRow } from "./CheckRow";
import { FilterButton } from "./FilterButton";
import { ParticipantRow } from "./ParticipantRow";

interface ParticipantFilterProps {
  slotUnit: EventSlotUnit;
  triggerRef?: Ref<HTMLButtonElement>;
  participants: Participant[];
  value: ParticipantFilterValue;
  onChange: (value: ParticipantFilterValue) => void;
}

export function ParticipantFilter({
  slotUnit,
  triggerRef,
  participants,
  value,
  onChange,
}: ParticipantFilterProps) {
  const t = useTranslations("joined.results");
  const [isOpen, setIsOpen] = useState(false);
  // Changes stay in a draft until confirmed, so toggling doesn't recompute the heatmap
  const [draft, setDraft] = useState(value);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const allSelected = draft.selected.size === participants.length;
  const noneSelected = draft.selected.size === 0;

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const toggleOpen = () => {
    if (!isOpen) setDraft(value);
    setIsOpen(!isOpen);
  };

  const applyFilter = () => {
    onChange(draft);
    setIsOpen(false);
  };

  return (
    <div className="relative ml-auto" ref={dropdownRef}>
      <FilterButton
        ref={triggerRef}
        participants={participants}
        value={value}
        isOpen={isOpen}
        onToggle={toggleOpen}
      />

      {/* Dropdown */}
      {isOpen && (
        <div
          className={`absolute top-full right-0 mt-2 ${Z_INDEX.DROPDOWN_OVER_GRID} w-72 sm:w-80 bg-white dark:bg-zinc-800 rounded-xl shadow-xl border border-gray-200 dark:border-zinc-700 overflow-hidden`}
        >
          <div className="px-4 pt-4 pb-2">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {t("filterTitle")}
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
              {t.rich("requiredHint", {
                unit: slotUnit,
                star: () => (
                  <Star
                    className="inline size-3.5 -translate-y-px fill-current text-emerald-600 dark:text-emerald-400"
                    aria-hidden
                  />
                ),
              })}
            </p>
          </div>

          <div className="max-h-72 overflow-y-auto overscroll-contain px-2 pb-2">
            <CheckRow
              state={
                allSelected ? "checked" : noneSelected ? "unchecked" : "partial"
              }
              onToggle={() =>
                setDraft(
                  toggleAll(
                    draft,
                    participants.map(({ userId }) => userId),
                  ),
                )
              }
              className="w-full"
            >
              <span className="text-sm text-zinc-700 dark:text-zinc-300">
                {t("selectAll")}
              </span>
              <span className="ml-auto text-xs tabular-nums text-zinc-400 dark:text-zinc-500">
                {draft.selected.size}/{participants.length}
              </span>
            </CheckRow>

            {participants.map((participant) => {
              const { userId } = participant;
              return (
                <ParticipantRow
                  key={userId}
                  participant={participant}
                  isSelected={draft.selected.has(userId)}
                  isRequired={draft.required.has(userId)}
                  onToggleSelected={() =>
                    setDraft(toggleSelected(draft, userId))
                  }
                  onToggleRequired={() =>
                    setDraft(toggleRequired(draft, userId))
                  }
                />
              );
            })}
          </div>

          <div className="p-3 border-t border-gray-100 dark:border-zinc-700">
            <button
              onClick={applyFilter}
              disabled={isSameFilter(draft, value)}
              className="w-full px-3 py-2 text-sm font-medium text-white bg-emerald-600 hover:bg-emerald-700 dark:bg-emerald-700 dark:hover:bg-emerald-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {t("applyFilter")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
