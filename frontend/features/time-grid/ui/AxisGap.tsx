/** Marks missing days between two columns; the header and every row share its width. */
export function AxisGap() {
  return (
    <div
      aria-hidden
      className="w-1.5 sm:w-2.5 shrink-0 bg-gray-100 dark:bg-zinc-800"
    />
  );
}
