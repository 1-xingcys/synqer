"use client";

import { useCallback, useLayoutEffect, useRef, type RefObject } from "react";

const SLIDE: KeyframeAnimationOptions = {
  duration: 300,
  easing: "cubic-bezier(0.2, 0, 0, 1)",
};

interface UsePageSlideProps {
  currentPage: number;
  setCurrentPage: (page: number) => void;
}

interface UsePageSlideReturn {
  /** The first child of each slide area is the content that slides. */
  datesSlideRef: RefObject<HTMLDivElement | null>;
  cellsSlideRef: RefObject<HTMLDivElement | null>;
  slideToPage: (page: number) => void;
}

/** The dates or the cells, which slide together. */
interface SlidingPart {
  area: HTMLElement;
  oldContent: HTMLElement;
}

/** Slides the old page of dates out as the new one comes in, like a carousel. */
export function usePageSlide({
  currentPage,
  setCurrentPage,
}: UsePageSlideProps): UsePageSlideReturn {
  const datesSlideRef = useRef<HTMLDivElement>(null);
  const cellsSlideRef = useRef<HTMLDivElement>(null);
  // Set only by slideToPage, so a page that changes on resize does not slide.
  const pendingRef = useRef<{
    direction: 1 | -1;
    parts: SlidingPart[];
  } | null>(null);

  const slideToPage = useCallback(
    (page: number) => {
      if (page === currentPage) return;
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pendingRef.current = {
          direction: page > currentPage ? 1 : -1,
          parts: [datesSlideRef, cellsSlideRef]
            .map(({ current }) => current && copyPart(current))
            .filter((part) => part !== null),
        };
      }
      setCurrentPage(page);
    },
    [currentPage, setCurrentPage],
  );

  useLayoutEffect(() => {
    const pending = pendingRef.current;
    pendingRef.current = null;
    if (!pending) return;
    const stops = pending.parts.map((part) =>
      slidePart(part, pending.direction),
    );
    return () => stops.forEach((stop) => stop());
  }, [currentPage]);

  return { datesSlideRef, cellsSlideRef, slideToPage };
}

/** Copies the content as a still, so only one live page answers to touches. */
function copyPart(area: HTMLElement): SlidingPart | null {
  const oldContent = area.firstElementChild?.cloneNode(true);
  if (!(oldContent instanceof HTMLElement)) return null;
  oldContent.inert = true;
  Object.assign(oldContent.style, {
    position: "absolute",
    inset: "0",
    pointerEvents: "none",
  });
  return { area, oldContent };
}

/** Returns a function that ends the slide at once. */
function slidePart({ area, oldContent }: SlidingPart, direction: 1 | -1) {
  const newContent = area.firstElementChild;
  area.append(oldContent);
  area.style.overflow = "hidden";

  // The edge of the next page is already on screen, so it only moves the rest.
  const peek = area.querySelector<HTMLElement>("[data-page-peek]");
  const distance = area.clientWidth - (peek?.offsetWidth ?? 0);
  // The new page starts right where the old one showed the edge of it.
  const oldPeek = oldContent.querySelector<HTMLElement>("[data-page-peek]");
  if (direction === 1 && oldPeek) oldPeek.style.visibility = "hidden";

  const entering = newContent?.animate(
    { transform: [`translateX(${direction * distance}px)`, "none"] },
    SLIDE,
  );
  const leaving = oldContent.animate(
    { transform: ["none", `translateX(${direction * -distance}px)`] },
    SLIDE,
  );
  const stop = () => {
    entering?.cancel();
    // Left running, it would finish during the next slide and unclip that one.
    leaving.cancel();
    oldContent.remove();
    area.style.overflow = "";
  };
  leaving.onfinish = stop;
  return stop;
}
