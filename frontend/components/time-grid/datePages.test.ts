import { describe, expect, it } from "@jest/globals";
import { findPageOfDate } from "./datePages";

const pageOf = (dateIndex: number, datesPerPage: number, dateCount = 31) =>
  findPageOfDate({ dateIndex, dateCount, datesPerPage });

describe("findPageOfDate", () => {
  it("keeps the first date of a page on screen when more dates fit", () => {
    // The fifth page of five dates starts at the 21st.
    expect(pageOf(20, 5)).toBe(4);
    expect(pageOf(20, 6)).toBe(3);
    expect(pageOf(20, 7)).toBe(2);
  });

  it("finds the same page again for the first date of every page", () => {
    for (const datesPerPage of [5, 6, 7]) {
      for (let page = 0; page * datesPerPage < 31; page++) {
        expect(pageOf(page * datesPerPage, datesPerPage)).toBe(page);
      }
    }
  });

  it("stays on the last page when there are fewer dates than before", () => {
    expect(pageOf(20, 5, 12)).toBe(2);
    expect(pageOf(20, 5, 0)).toBe(0);
  });
});
