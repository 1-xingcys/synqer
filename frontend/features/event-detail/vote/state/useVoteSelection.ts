"use client";

import { useState, useCallback, useMemo } from "react";
import type { TimeSlot } from "@/components/time-grid/types";
import { VoteMode } from "@/types/event";
import {
  getSavedAvailableSlotIds,
  projectSelectionForMode,
  mapDisplayDiffToAvailableDiff,
  getClearSelectionAvailableSlotIds,
  getSelectAllAvailableSlotIds,
  getMarkUnavailableDiff,
} from "../logic/selection";

interface UseVoteSelectionProps {
  slots: TimeSlot[];
  committedSlots: Set<string>;
  stagedSlots: Set<string>;
  hasStagedVoteDraft: boolean;
  hasVoted: boolean;
  /** The host's default mode, used until the visitor picks one themselves. */
  initialVoteMode: VoteMode;
  onSelectionCommit: (
    addSlotIds: string[],
    removeSlotIds: string[],
    voteMode: VoteMode,
  ) => void;
}

interface UseVoteSelectionReturn {
  displaySelection: Set<string>;
  committedDisplaySelection: Set<string>;
  voteMode: VoteMode;
  setVoteMode: (mode: VoteMode) => void;
  commitDisplaySelectionChange: (
    addDisplaySlotIds: string[],
    removeDisplaySlotIds: string[],
  ) => void;
  /** Flip each slot on its own. */
  flipSlots: (slotIds: string[]) => void;
  /** Select the whole group, or clear it when all of it is selected. */
  toggleGroup: (slotIds: string[]) => void;
  clearSelection: () => void;
  selectAll: () => void;
  /** Switch to picking available slots and select all of them. */
  markAllAvailable: () => void;
  applyConflicts: (conflictingSlotIds: string[]) => void;
  isGroupSelected: (slotIds: string[]) => boolean;
}

function diffSets(currentSet: Set<string>, targetSet: Set<string>) {
  const addSlotIds: string[] = [];
  const removeSlotIds: string[] = [];

  targetSet.forEach((slotId) => {
    if (!currentSet.has(slotId)) addSlotIds.push(slotId);
  });

  currentSet.forEach((slotId) => {
    if (!targetSet.has(slotId)) removeSlotIds.push(slotId);
  });

  return { addSlotIds, removeSlotIds };
}

/**
 * The visitor's selection in the current mode, and the ways to change it.
 * Works from the draft when there is one, otherwise from the saved vote.
 */
export function useVoteSelection({
  slots,
  committedSlots,
  stagedSlots,
  hasStagedVoteDraft,
  hasVoted,
  initialVoteMode,
  onSelectionCommit,
}: UseVoteSelectionProps): UseVoteSelectionReturn {
  const [voteMode, setVoteModeState] = useState<VoteMode>(initialVoteMode);
  const allSlotIds = useMemo(() => slots.map((slot) => slot.id), [slots]);

  const effectiveAvailableSlots = useMemo(() => {
    if (hasStagedVoteDraft) {
      return new Set(stagedSlots);
    }

    return getSavedAvailableSlotIds({
      hasVoted,
      committedSlotIds: committedSlots,
      voteMode,
      allSlotIds,
    });
  }, [
    hasStagedVoteDraft,
    stagedSlots,
    hasVoted,
    committedSlots,
    voteMode,
    allSlotIds,
  ]);

  const displaySelection = useMemo(
    () =>
      projectSelectionForMode(effectiveAvailableSlots, allSlotIds, voteMode),
    [effectiveAvailableSlots, allSlotIds, voteMode],
  );

  const committedDisplaySelection = useMemo(() => {
    if (!hasVoted) return new Set<string>();
    return projectSelectionForMode(committedSlots, allSlotIds, voteMode);
  }, [hasVoted, committedSlots, allSlotIds, voteMode]);

  const commitDisplaySelectionChange = useCallback(
    (addDisplaySlotIds: string[], removeDisplaySlotIds: string[]) => {
      const { addSlotIds, removeSlotIds } = mapDisplayDiffToAvailableDiff(
        voteMode,
        addDisplaySlotIds,
        removeDisplaySlotIds,
      );
      onSelectionCommit(addSlotIds, removeSlotIds, voteMode);
    },
    [voteMode, onSelectionCommit],
  );

  const isGroupSelected = useCallback(
    (slotIds: string[]) =>
      slotIds.length > 0 && slotIds.every((id) => displaySelection.has(id)),
    [displaySelection],
  );

  const flipSlots = useCallback(
    (slotIds: string[]) =>
      commitDisplaySelectionChange(
        slotIds.filter((id) => !displaySelection.has(id)),
        slotIds.filter((id) => displaySelection.has(id)),
      ),
    [displaySelection, commitDisplaySelectionChange],
  );

  const toggleGroup = useCallback(
    (slotIds: string[]) =>
      flipSlots(
        isGroupSelected(slotIds)
          ? slotIds
          : slotIds.filter((id) => !displaySelection.has(id)),
      ),
    [displaySelection, flipSlots, isGroupSelected],
  );

  const setVoteMode = useCallback((newMode: VoteMode) => {
    setVoteModeState(newMode);
  }, []);

  const clearSelection = useCallback(() => {
    const targetAvailable = new Set(
      getClearSelectionAvailableSlotIds(voteMode, allSlotIds),
    );
    const { addSlotIds, removeSlotIds } = diffSets(
      effectiveAvailableSlots,
      targetAvailable,
    );
    onSelectionCommit(addSlotIds, removeSlotIds, voteMode);
  }, [voteMode, allSlotIds, effectiveAvailableSlots, onSelectionCommit]);

  const selectAll = useCallback(() => {
    const targetAvailable = new Set(
      getSelectAllAvailableSlotIds(voteMode, allSlotIds),
    );
    const { addSlotIds, removeSlotIds } = diffSets(
      effectiveAvailableSlots,
      targetAvailable,
    );
    onSelectionCommit(addSlotIds, removeSlotIds, voteMode);
  }, [voteMode, allSlotIds, effectiveAvailableSlots, onSelectionCommit]);

  const markAllAvailable = useCallback(() => {
    setVoteModeState(VoteMode.AVAILABLE);
    onSelectionCommit(allSlotIds, [], VoteMode.AVAILABLE);
  }, [allSlotIds, onSelectionCommit]);

  const applyConflicts = useCallback(
    (conflictingSlotIds: string[]) => {
      const { addSlotIds, removeSlotIds } = getMarkUnavailableDiff(
        effectiveAvailableSlots,
        conflictingSlotIds,
      );
      onSelectionCommit(addSlotIds, removeSlotIds, voteMode);
    },
    [effectiveAvailableSlots, onSelectionCommit, voteMode],
  );

  return {
    displaySelection,
    committedDisplaySelection,
    voteMode,
    setVoteMode,
    commitDisplaySelectionChange,
    flipSlots,
    toggleGroup,
    clearSelection,
    selectAll,
    markAllAvailable,
    applyConflicts,
    isGroupSelected,
  };
}
