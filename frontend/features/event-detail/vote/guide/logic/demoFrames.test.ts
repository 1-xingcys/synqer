import type { DemoCell } from "./demoCells";
import {
  buildOpenToolsFrames,
  buildSelectFrames,
  swipeDistance,
} from "./demoFrames";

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
const dateBox = (date: number) => ({
  ...cell(0, date).box,
  top: 60,
  bottom: 100,
});
const swipe = {
  strip: { top: 100, bottom: 200, left: 0, right: 40 },
  distance: 50,
};

describe("buildSelectFrames", () => {
  const date = { box: dateBox(2), slotIds: ["2#0", "2#1", "2#2"] };
  const all = buildSelectFrames({ cells: grid(2, 3), date, swipe });

  it("drags, taps a date, then scrolls", () => {
    const order = all
      .map(({ gesture }) => gesture)
      .filter((gesture, index, list) => gesture !== list[index - 1]);
    expect(order).toEqual(["drag", "tapDate", "swipe"]);
  });

  it("selects and outlines the rectangle like a real drag", () => {
    const drag = all.filter(({ grid: state }) => state.isDragging);
    expect([...drag[0].grid.slotIds]).toEqual(["0#0"]);
    const { grid: state } = drag[drag.length - 1];
    expect([...state.slotIds].sort()).toEqual(
      grid(2, 3)
        .flat()
        .flatMap(({ slotIds }) => slotIds)
        .sort(),
    );
    expect(state.dragRect).toEqual({
      minRow: 0,
      maxRow: 1,
      minDate: 0,
      maxDate: 2,
    });
  });

  it("selects every cell of the tapped date", () => {
    const tapped = all.filter(
      ({ gesture, grid: state }) =>
        gesture === "tapDate" && state.slotIds.size > 0,
    );
    expect(tapped).toHaveLength(1);
    expect([...tapped[0].grid.slotIds]).toEqual(date.slotIds);
  });

  it("moves the cells as far as the finger, then puts them back", () => {
    const scroll = all.filter(({ gesture }) => gesture === "swipe");
    const index = scroll.findIndex(({ scrolledBy }) => scrolledBy === 50);
    expect(scroll[index - 1].y - scroll[index].y).toBe(50);
    expect(scroll[index].grid.isScrolled).toBe(true);
    expect(scroll[scroll.length - 1].scrolledBy).toBeUndefined();
    expect(all[0].grid.isScrolled).toBe(false);
  });

  it("never jumps while the hand is visible", () => {
    all.slice(1).forEach((frame, index) => {
      const previous = all[index];
      const moved = frame.x !== previous.x || frame.y !== previous.y;
      if (moved && frame.isVisible) expect(frame.moveMs).toBeGreaterThan(0);
    });
  });

  it("starts and ends each round with nothing selected", () => {
    expect(all[0].grid.slotIds.size).toBe(0);
    expect(all[all.length - 1].grid.slotIds.size).toBe(0);
  });

  it("plays a round quickly, but lets the hand fade before it jumps", () => {
    const total = all.reduce((sum, { durationMs }) => sum + durationMs, 0);
    expect(total).toBeLessThan(6000);
    all.slice(1, -1).forEach((frame, index) => {
      const isFading = !frame.isVisible && all[index].isVisible;
      if (isFading) expect(frame.durationMs).toBeGreaterThanOrEqual(300);
    });
  });

  it("has nothing to play without cells", () => {
    expect(buildSelectFrames({ cells: [] })).toEqual([]);
  });
});

describe("buildOpenToolsFrames", () => {
  it("ends with a tap in the middle of the button", () => {
    const frames = buildOpenToolsFrames({
      top: 0,
      bottom: 32,
      left: 300,
      right: 340,
    });
    expect(frames[frames.length - 1]).toMatchObject({
      x: 320,
      y: 16,
      isVisible: true,
      isPressed: true,
    });
  });
});

describe("swipeDistance", () => {
  it("is limited by the strip or by the room left to scroll", () => {
    expect(swipeDistance(swipe.strip, 500)).toBeCloseTo(65);
    expect(swipeDistance(swipe.strip, 50)).toBe(50);
  });
});
