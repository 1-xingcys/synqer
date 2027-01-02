/** Whose votes count, and which of them have to be there. */
export interface ParticipantFilterValue {
  selected: ReadonlySet<string>;
  /** Always among the selected. */
  required: ReadonlySet<string>;
}

/** Leaving someone out also stops them from being required. */
export function toggleSelected(
  { selected, required }: ParticipantFilterValue,
  userId: string,
): ParticipantFilterValue {
  return selected.has(userId)
    ? {
        selected: without(selected, userId),
        required: without(required, userId),
      }
    : { selected: new Set([...selected, userId]), required };
}

/** Requiring someone also selects them. */
export function toggleRequired(
  { selected, required }: ParticipantFilterValue,
  userId: string,
): ParticipantFilterValue {
  return required.has(userId)
    ? { selected, required: without(required, userId) }
    : {
        selected: new Set([...selected, userId]),
        required: new Set([...required, userId]),
      };
}

/** Selects everyone, or leaves everyone out when they already all are. */
export function toggleAll(
  { selected, required }: ParticipantFilterValue,
  userIds: string[],
): ParticipantFilterValue {
  return userIds.every((id) => selected.has(id))
    ? { selected: new Set(), required: new Set() }
    : { selected: new Set(userIds), required };
}

export function isSameFilter(
  left: ParticipantFilterValue,
  right: ParticipantFilterValue,
): boolean {
  return (
    hasSameIds(left.selected, right.selected) &&
    hasSameIds(left.required, right.required)
  );
}

function hasSameIds(left: ReadonlySet<string>, right: ReadonlySet<string>) {
  return left.size === right.size && [...left].every((id) => right.has(id));
}

function without(ids: ReadonlySet<string>, userId: string) {
  return new Set([...ids].filter((id) => id !== userId));
}
