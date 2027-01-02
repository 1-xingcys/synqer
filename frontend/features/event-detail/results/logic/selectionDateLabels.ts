import { mergeAxisSpans, type AxisSpan } from "@/lib/event/axisSpan";
import { formatAxisKeyLabel } from "@/lib/event/event-presentation";
import { formatDaySpanLabel } from "@/lib/event/event-time";

/** One label per run of days, such as "3/5 (Fri) - 3/7 (Sun)". */
export function selectionDateLabels(
  spans: AxisSpan[],
  locale: string,
): string[] {
  return mergeAxisSpans(spans).map((span) =>
    span.axisType === "DATE"
      ? formatDaySpanLabel(span.startDay, span.endDay, locale)
      : formatAxisKeyLabel(span, locale),
  );
}
