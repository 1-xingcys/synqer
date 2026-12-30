import { describe, expect, it } from "@jest/globals";
import { calendarDay } from "@/lib/time";
import { toggleAllDates, toggleDates } from "./candidateDates";

const days = (...values: string[]) => values.map((value) => calendarDay(value));

describe("toggleDates", () => {
  it("flips each picked day and keeps the result in order", () => {
    expect(
      toggleDates(
        days("2027-08-02", "2027-08-14"),
        days("2027-08-01", "2027-08-02", "2027-08-03"),
      ),
    ).toEqual(["2027-08-01", "2027-08-03", "2027-08-14"]);
  });
});

describe("toggleAllDates", () => {
  const saturdays = days("2027-08-07", "2027-08-14");

  it("completes a partly selected group", () => {
    expect(toggleAllDates(days("2027-08-01", "2027-08-14"), saturdays)).toEqual(
      ["2027-08-01", "2027-08-07", "2027-08-14"],
    );
  });

  it("clears a fully selected group and leaves other days alone", () => {
    expect(toggleAllDates(days("2027-08-01", ...saturdays), saturdays)).toEqual(
      ["2027-08-01"],
    );
  });

  it("does nothing when no day in the group can be selected", () => {
    expect(toggleAllDates(days("2027-08-01"), [])).toEqual(["2027-08-01"]);
  });
});
