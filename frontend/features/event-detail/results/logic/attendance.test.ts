import { describe, expect, it } from "@jest/globals";
import type { TimeSlot } from "@/components/time-grid/types";
import { buildAttendance, listNotFullyAvailable } from "./attendance";

const person = (userId: string, hasVoted = true) => ({
  userId,
  displayName: userId,
  hasVoted,
});

const slot = (id: string, index: number): TimeSlot => ({
  id,
  axisType: "DATE",
  axisDate: "2027-01-07",
  startMinute: index * 15,
  endMinute: index * 15 + 15,
  index,
});

/** Builds votes from strings such as "1101", one character per slot. */
function attendanceOf(votes: Record<string, string>, runLengths: number[]) {
  const ids = [...Array(runLengths.reduce((a, b) => a + b, 0)).keys()].map(
    String,
  );
  let from = 0;
  const runs = runLengths.map((length) =>
    ids.slice(from, (from += length)).map(slot),
  );
  const votesBySlot = Object.fromEntries(
    ids.map((slotId, index) => [
      slotId,
      Object.keys(votes)
        .filter((userId) => votes[userId][index] === "1")
        .map((userId) => ({ slotId, userId, userDisplayName: userId })),
    ]),
  );
  return buildAttendance({
    runs,
    votesBySlot,
    participants: [
      ...Object.keys(votes).map((userId) => person(userId)),
      person("late", false),
    ],
  });
}
const ids = (people: { userId: string }[]) => people.map((p) => p.userId);

describe("buildAttendance", () => {
  it("sorts people by how much of the selection they can make", () => {
    const result = attendanceOf({ ann: "1111", bob: "1100", cat: "0000" }, [4]);

    expect(ids(result.available)).toEqual(["ann"]);
    expect(ids(result.unavailable)).toEqual(["cat"]);
    expect(ids(result.notVoted)).toEqual(["late"]);
    expect(result.total).toBe(4);
    expect(result.partial).toEqual([
      {
        participant: person("bob"),
        availableRatio: 0.5,
        stretchesByRun: [
          [
            { start: 0, length: 2, isAvailable: true },
            { start: 2, length: 2, isAvailable: false },
          ],
        ],
      },
    ]);
  });

  it("has nobody partly available when one slot is selected", () => {
    const result = attendanceOf({ ann: "1", bob: "0" }, [1]);
    expect(result.partial).toEqual([]);
    expect(ids(result.available)).toEqual(["ann"]);
    expect(ids(result.unavailable)).toEqual(["bob"]);
  });

  it("marks the stretch with the most people", () => {
    const { countsByRun } = attendanceOf(
      { ann: "1111", bob: "1110", cat: "0111" },
      [4],
    );
    expect(countsByRun).toEqual([
      [
        { start: 0, length: 1, count: 2, isBest: false },
        { start: 1, length: 2, count: 3, isBest: true },
        { start: 3, length: 1, count: 2, isBest: false },
      ],
    ]);
  });

  it("splits where the people change though the number does not", () => {
    const { countsByRun } = attendanceOf({ bob: "1100", cat: "0011" }, [4]);
    expect(countsByRun).toEqual([
      [
        { start: 0, length: 2, count: 1, isBest: false },
        { start: 2, length: 2, count: 1, isBest: false },
      ],
    ]);
  });

  it("keeps runs apart", () => {
    const { partial, countsByRun } = attendanceOf({ bob: "110" }, [2, 1]);
    expect(partial[0].stretchesByRun).toEqual([
      [{ start: 0, length: 2, isAvailable: true }],
      [{ start: 0, length: 1, isAvailable: false }],
    ]);
    expect(countsByRun.map((run) => run.map(({ count }) => count))).toEqual([
      [1],
      [0],
    ]);
  });
});

describe("listNotFullyAvailable", () => {
  it("lists partly available people first and leaves out the rest", () => {
    const people = listNotFullyAvailable(
      attendanceOf({ ann: "11", bob: "00", cat: "10" }, [2]),
    );
    expect(
      people.map(({ participant, availableRatio }) => [
        participant.userId,
        availableRatio,
      ]),
    ).toEqual([
      ["cat", 0.5],
      ["bob", 0],
      ["late", "notVoted"],
    ]);
  });

  it("is empty when everyone can make it", () => {
    const attendance = attendanceOf({ ann: "11" }, [2]);
    expect(listNotFullyAvailable({ ...attendance, notVoted: [] })).toEqual([]);
  });
});
