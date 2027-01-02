import type { ReactNode } from "react";
import type { TimeSlot } from "@/components/time-grid/types";

/** One line of the chart; every line shares the same two columns. */
export function TimelineRow({
  label,
  children,
}: {
  label: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] items-center gap-3">
      <div className="min-w-0">{label}</div>
      {children}
    </div>
  );
}

/** Lays runs out by length, with a gap where days or times are missing. */
export function TimelineRuns({
  runs,
  children,
}: {
  runs: TimeSlot[][];
  children: (index: number) => ReactNode;
}) {
  return (
    <div className="flex gap-2">
      {runs.map((run, index) => (
        <div
          key={run[0].id}
          className="min-w-0"
          style={{ flex: `${run.length} 1 0%` }}
        >
          {children(index)}
        </div>
      ))}
    </div>
  );
}
