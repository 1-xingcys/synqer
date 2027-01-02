import { datesAndCellsBox, isSameArea, toGuideArea } from "./guideArea";

const dates = { top: 100, left: 10, right: 310, bottom: 150 };

describe("datesAndCellsBox", () => {
  it("covers the dates and only the first cells of a tall grid", () => {
    const cells = { top: 150, left: 10, right: 310, bottom: 900 };
    expect(datesAndCellsBox(dates, cells)).toEqual({
      top: 100,
      left: 10,
      right: 310,
      bottom: 294,
    });
  });

  it("stops at the end of a short grid", () => {
    const cells = { top: 150, left: 10, right: 310, bottom: 200 };
    expect(datesAndCellsBox(dates, cells).bottom).toBe(200);
  });

  it("starts at the dates when the cells have scrolled behind them", () => {
    const cells = { top: -500, left: 10, right: 310, bottom: 120 };
    expect(datesAndCellsBox(dates, cells)).toMatchObject({
      top: 100,
      bottom: 150,
    });
  });
});

describe("toGuideArea", () => {
  it("leaves a margin on every side", () => {
    expect(toGuideArea(dates)).toEqual({
      top: 96,
      left: 6,
      width: 308,
      height: 58,
    });
  });
});

describe("isSameArea", () => {
  it("compares by value and handles a missing area", () => {
    const area = toGuideArea(dates);
    expect(isSameArea(area, { ...area })).toBe(true);
    expect(isSameArea(area, { ...area, top: 0 })).toBe(false);
    expect(isSameArea(area, null)).toBe(false);
    expect(isSameArea(null, null)).toBe(true);
  });
});
