import { pickDemoCells, pickDemoDate, type DemoCell } from "./demoCells";

const cell = (row: number, date: number): DemoCell => ({
  box: {
    top: 100 + row * 40,
    bottom: 140 + row * 40,
    left: 50 + date * 60,
    right: 110 + date * 60,
  },
  slotIds: [`${date}#${row}`],
  position: { row, date },
});
const grid = (rows: number, columns: number) =>
  Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => cell(row, column)),
  );
const view = { top: 100, bottom: 240 };
const dateBox = (date: number) => ({
  ...cell(0, date).box,
  top: 60,
  bottom: 100,
});
describe("pickDemoCells", () => {
  it("takes the first cells in view", () => {
    expect(pickDemoCells(grid(6, 5).flat(), view, 2)).toEqual(grid(2, 3));
  });

  it("skips rows scrolled behind the dates", () => {
    const scrolled = { top: 130, bottom: 270 };
    const picked = pickDemoCells(grid(6, 5).flat(), scrolled, 2);
    expect(picked[0][0]).toEqual(cell(1, 0));
  });

  it("allows for rounding", () => {
    const rounded = { top: 100.5, bottom: 239.5 };
    const picked = pickDemoCells(grid(6, 5).flat(), rounded, 2);
    expect(picked[0][0]).toEqual(cell(0, 0));
  });

  it("goes down a single column", () => {
    expect(pickDemoCells(grid(6, 1).flat(), view, 2)).toEqual(grid(3, 1));
  });

  it("prefers a later row with more neighbours over a lone first day", () => {
    const cells = [cell(0, 4), cell(1, 0), cell(1, 1), cell(1, 3)];
    expect(pickDemoCells(cells, view, 1)).toEqual([[cell(1, 0), cell(1, 1)]]);
  });

  it("finds nothing when no cell is in view", () => {
    const elsewhere = { top: 0, bottom: 50 };
    expect(pickDemoCells(grid(2, 2).flat(), elsewhere, 2)).toEqual([]);
  });
});

describe("pickDemoDate", () => {
  it("selects the whole column, including rows out of view", () => {
    const dates = [0, 1, 2].map(dateBox);
    expect(pickDemoDate(dates, grid(6, 3).flat(), cell(1, 2))).toEqual({
      box: dates[2],
      slotIds: ["2#0", "2#1", "2#2", "2#3", "2#4", "2#5"],
    });
  });

  it("finds nothing without a date above the cell", () => {
    expect(
      pickDemoDate([dateBox(0)], grid(2, 3).flat(), cell(0, 2)),
    ).toBeUndefined();
  });
});
