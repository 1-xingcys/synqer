import { cn } from "@/lib/ui/utils";
import { Z_INDEX } from "@/lib/ui/zIndex";

/**
 * Darkens the areas behind Safari's own bars along with a dimmed page. Safari
 * 26 colours them from the frontmost fixed element at each edge, but skips
 * translucent ones such as the dimming itself. Each strip needs a solid colour,
 * the full width and over 10px; clipped to text it has none of, it is invisible.
 */
export function DimmedBrowserBars() {
  return ["top-0", "bottom-0"].map((edge) => (
    <div
      key={edge}
      aria-hidden="true"
      className={cn(
        "pointer-events-none fixed inset-x-0 h-3 bg-[#808080] bg-clip-text dark:bg-[#0c0c0e]",
        edge,
        Z_INDEX.MODAL_CONTENT,
      )}
    />
  ));
}
