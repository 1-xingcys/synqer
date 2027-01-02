import {
  buildCellsFrames,
  buildFilterFrames,
  pickDemoColumn,
  pickDemoDays,
} from "./resultsDemo";

const cell = (row: number, date: number, count = 0) => ({
  key: `${date}:${row}`,
  box: {
    top: 100 + row * 40,
    bottom: 140 + row * 40,
    left: 50 + date * 60,
    right: 110 + date * 60,
  },
  count,
});
const view = { top: 100, bottom: 244 };

describe("pickDemoColumn", () => {
  it("takes the top of the column with the highest counts", () => {
    const cells = [0, 1, 2, 3, 4].flatMap((row) => [
      cell(row, 0),
      cell(row, 1, 2),
      cell(row, 2, 1),
    ]);
    expect(pickDemoColumn(cells, view).map(({ key }) => key)).toEqual([
      "1:0",
      "1:1",
      "1:2",
    ]);
  });

  it("ignores counts out of view, and takes the first column on a tie", () => {
    const cells = [cell(0, 0), cell(0, 1), cell(9, 1, 5)];
    expect(pickDemoColumn(cells, view)).toEqual([cell(0, 0)]);
  });

  it("finds nothing when no cell is in view", () => {
    expect(pickDemoColumn([cell(9, 0)], view)).toEqual([]);
  });
});

describe("pickDemoDays", () => {
  const keys = (cells: { key: string }[]) => cells.map(({ key }) => key);

  it("takes the neighbouring days with the highest counts", () => {
    const week = (row: number, counts: number[]) =>
      counts.map((count, date) => cell(row, date, count));
    const days = [...week(0, [0, 0, 0, 0, 0]), ...week(1, [0, 1, 0, 2, 3])];
    expect(keys(pickDemoDays(days, view))).toEqual(["2:1", "3:1", "4:1"]);
  });

  it("does not drag across a missing day", () => {
    const days = [cell(0, 0, 1), cell(0, 1, 1), cell(0, 3, 1)];
    expect(keys(pickDemoDays(days, view))).toEqual(["0:0", "1:0"]);
  });

  it("takes the first widest run when nobody can make any day", () => {
    const days = [cell(0, 4), cell(1, 0), cell(1, 1), cell(1, 2), cell(1, 3)];
    expect(keys(pickDemoDays(days, view))).toEqual(["0:1", "1:1", "2:1"]);
  });
});

describe("buildCellsFrames", () => {
  const frames = buildCellsFrames([cell(0, 1), cell(1, 1), cell(2, 1)]);
  const selectedDuring = (gesture: string) =>
    frames
      .filter((frame) => frame.gesture === gesture)
      .map(({ selectedCells }) => selectedCells.size);

  it("selects one cell with a tap, then more with a drag", () => {
    expect(Math.max(...selectedDuring("tap"))).toBe(1);
    expect(Math.max(...selectedDuring("drag"))).toBe(3);
    expect(frames[0].gesture).toBe("tap");
  });

  it("starts and ends each round with nothing selected", () => {
    expect(frames[0].selectedCells.size).toBe(0);
    expect(frames[frames.length - 1].selectedCells.size).toBe(0);
  });

  it("only taps when there is nothing to drag to", () => {
    const single = buildCellsFrames([cell(0, 0)]);
    expect(single.every(({ gesture }) => gesture === "tap")).toBe(true);
    expect(buildCellsFrames([])).toEqual([]);
  });
});

describe("buildFilterFrames", () => {
  it("taps the middle of the button and selects no cells", () => {
    const frames = buildFilterFrames({
      top: 0,
      bottom: 40,
      left: 200,
      right: 300,
    });
    expect(frames.find(({ isPressed }) => isPressed)).toMatchObject({
      x: 250,
      y: 20,
    });
    expect(frames.every(({ selectedCells }) => selectedCells.size === 0)).toBe(
      true,
    );
  });
});
