import { useEffect } from "react";

/** Stops the page behind an overlay from scrolling while `locked`. */
export function useScrollLock(locked: boolean) {
  useEffect(() => {
    if (!locked) return;

    const { overflow, paddingRight } = document.body.style;
    // Hiding the scrollbar widens the page, which would shift it sideways.
    const scrollbarWidth =
      window.innerWidth - document.documentElement.clientWidth;
    document.body.style.overflow = "hidden";
    if (scrollbarWidth > 0) {
      document.body.style.paddingRight = `${scrollbarWidth}px`;
    }
    document.addEventListener("touchmove", keepPageStill, { passive: false });

    return () => {
      document.body.style.overflow = overflow;
      document.body.style.paddingRight = paddingRight;
      document.removeEventListener("touchmove", keepPageStill);
    };
  }, [locked]);
}

/** iOS can still move the page by touch when the body's overflow is hidden. */
function keepPageStill(event: TouchEvent) {
  // Leave pinch zoom alone.
  if (event.touches.length > 1) return;
  if (!isInsideScrollArea(event.target)) event.preventDefault();
}

function isInsideScrollArea(target: EventTarget | null) {
  let element = target instanceof Element ? target : null;
  while (element && element !== document.body) {
    const { overflowY } = getComputedStyle(element);
    if (
      (overflowY === "auto" || overflowY === "scroll") &&
      element.scrollHeight > element.clientHeight
    ) {
      return true;
    }
    element = element.parentElement;
  }
  return false;
}
