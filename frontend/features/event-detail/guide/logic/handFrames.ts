import { centerOf, type Box } from "./guideArea";

/** One moment of the hand that acts out the gestures. */
export interface HandFrame {
  gesture: string;
  x: number;
  y: number;
  isVisible: boolean;
  isPressed: boolean;
  /** How long the hand takes to get here; 0 jumps. */
  moveMs: number;
  durationMs: number;
}

/** A frame with what the page shows during it. */
export type FrameWithState<State> = Omit<HandFrame, "gesture"> & {
  state: State;
};

const DRAG_STEP_MS = 220;

/** The hand drags from the first box to the last, one at a time. */
export function dragFrames<State>(
  steps: { box: Box; state: State }[],
  { idle, released }: { idle: State; released: State },
): FrameWithState<State>[] {
  if (steps.length === 0) return [];
  const path = steps.map(({ box, state }) => ({
    at: {
      ...centerOf(box),
      isVisible: true,
      isPressed: true,
      moveMs: DRAG_STEP_MS,
    },
    state,
  }));
  const first = path[0];
  const last = path[path.length - 1];
  const rest = { isPressed: false, moveMs: 0 };
  return [
    { ...first.at, ...rest, isVisible: false, state: idle, durationMs: 50 },
    { ...first.at, ...rest, state: idle, durationMs: 350 },
    { ...first.at, state: first.state, durationMs: DRAG_STEP_MS },
    // A box joins once the hand is over its edge, halfway there.
    ...path.slice(1).flatMap(({ at, state }, index) => [
      { ...at, state: path[index].state, durationMs: DRAG_STEP_MS / 2 },
      { ...at, state, durationMs: DRAG_STEP_MS / 2 },
    ]),
    { ...last.at, ...rest, state: released, durationMs: 600 },
    { ...last.at, ...rest, isVisible: false, state: idle, durationMs: 300 },
  ];
}

/** The hand taps the middle of the box. */
export function tapFrames<State>(
  box: Box,
  { idle, tapped }: { idle: State; tapped: State },
): FrameWithState<State>[] {
  const up = { ...centerOf(box), isPressed: false, moveMs: 0 };
  return [
    { ...up, isVisible: false, state: idle, durationMs: 50 },
    { ...up, isVisible: true, state: idle, durationMs: 400 },
    { ...up, isVisible: true, isPressed: true, state: idle, durationMs: 200 },
    { ...up, isVisible: true, state: tapped, durationMs: 700 },
    { ...up, isVisible: false, state: idle, durationMs: 300 },
  ];
}
