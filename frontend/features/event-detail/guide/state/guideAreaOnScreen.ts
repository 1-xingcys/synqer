import { isSameArea, type Box, type GuideArea } from "../logic/guideArea";

/** Room for the card under the lit area. */
const CARD_ROOM = 240;
const TOP_MARGIN = 12;

/** Reports the lit area now and whenever it moves, until stopped. */
export function followArea(
  measure: () => GuideArea | null,
  onChange: (area: GuideArea) => void,
): () => void {
  let frame = 0;
  let shown: GuideArea | null = null;
  const follow = () => {
    const area = measure();
    if (area && !isSameArea(shown, area)) {
      shown = area;
      onChange(area);
    }
    frame = requestAnimationFrame(follow);
  };
  frame = requestAnimationFrame(follow);
  return () => cancelAnimationFrame(frame);
}

/** Scrolls the lit part and the card under it into view. */
export function revealBox({ top, bottom }: Pick<Box, "top" | "bottom">) {
  const hidden = bottom + CARD_ROOM - window.innerHeight;
  if (top < 0) jumpTo(window.scrollY + top - TOP_MARGIN);
  else if (hidden > 0) jumpTo(window.scrollY + Math.min(hidden, top));
}

/** Instant, since the open guide locks the page and would stop a smooth one. */
const jumpTo = (top: number) => window.scrollTo({ top, behavior: "instant" });
