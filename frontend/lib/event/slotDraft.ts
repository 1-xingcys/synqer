/** Unsaved slot changes, kept on the server until they are committed. */
export interface SlotDraft {
  slotIds: string[];
  /** The slots the draft started from. */
  baselineSlotIds: string[];
  updatedAt: string;
}

interface UpdateSlotDraftInput {
  draft: SlotDraft | null;
  /** Where a new draft starts from. */
  savedSlotIds: readonly string[] | ReadonlySet<string>;
  addSlotIds: string[];
  removeSlotIds: string[];
  /** Every slot of the event, in display order. */
  allSlotIds: string[];
}

export function orderByAllSlotIds(
  slotIds: ReadonlySet<string>,
  allSlotIds: string[],
): string[] {
  return allSlotIds.filter((slotId) => slotIds.has(slotId));
}

/** Apply a change to a draft. Null once nothing differs from its baseline. */
export function updateSlotDraft({
  draft,
  savedSlotIds,
  addSlotIds,
  removeSlotIds,
  allSlotIds,
}: UpdateSlotDraftInput): SlotDraft | null {
  const next = new Set(draft?.slotIds ?? savedSlotIds);
  addSlotIds.forEach((slotId) => next.add(slotId));
  removeSlotIds.forEach((slotId) => next.delete(slotId));

  const slotIds = orderByAllSlotIds(next, allSlotIds);
  const baselineSlotIds = orderByAllSlotIds(
    new Set(draft?.baselineSlotIds ?? savedSlotIds),
    allSlotIds,
  );

  const isUnchanged =
    slotIds.length === baselineSlotIds.length &&
    slotIds.every((slotId, index) => slotId === baselineSlotIds[index]);
  if (isUnchanged) return null;

  return { slotIds, baselineSlotIds, updatedAt: new Date().toISOString() };
}
