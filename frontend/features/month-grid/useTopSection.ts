import { useEffect, useRef, useState } from "react";

/** Index of the first section still visible below a sticky header. */
export function useTopSection() {
  const headerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const [topSection, setTopSection] = useState(0);

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;

    const update = () => {
      // Read on every call: sections change without this effect re-running.
      const sections = [...(bodyRef.current?.children ?? [])];
      // The extra pixel absorbs fractional scroll positions.
      const edge = header.getBoundingClientRect().bottom + 1;
      const index = sections.findIndex(
        (section) => section.getBoundingClientRect().bottom > edge,
      );
      setTopSection(index === -1 ? Math.max(sections.length - 1, 0) : index);
    };

    window.addEventListener("scroll", update, { passive: true });
    // The header grows when it shows a notice; this also runs once at the start.
    const observer = new ResizeObserver(update);
    observer.observe(header);
    return () => {
      window.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  return { headerRef, bodyRef, topSection };
}
