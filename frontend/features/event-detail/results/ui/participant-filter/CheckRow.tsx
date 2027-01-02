import type { ReactNode } from "react";
import { Check, Minus } from "lucide-react";
import { cn } from "@/lib/ui/utils";

type CheckState = "checked" | "partial" | "unchecked";

interface CheckRowProps {
  state: CheckState;
  onToggle: () => void;
  className?: string;
  children: ReactNode;
}

/** A line of the filter that is ticked by pressing anywhere on it. */
export function CheckRow({
  state,
  onToggle,
  className,
  children,
}: CheckRowProps) {
  return (
    <button
      onClick={onToggle}
      aria-pressed={state === "checked"}
      className={cn(
        "flex min-h-11 items-center gap-3 rounded-lg px-2 text-left transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-700/50",
        className,
      )}
    >
      <CheckMark state={state} />
      {children}
    </button>
  );
}

function CheckMark({ state }: { state: CheckState }) {
  const Icon = state === "partial" ? Minus : Check;
  return (
    <span
      className={cn(
        "flex size-4 shrink-0 items-center justify-center rounded border-2 transition-colors",
        state === "unchecked"
          ? "border-gray-300 dark:border-zinc-600"
          : "border-emerald-500 bg-emerald-500 text-white dark:border-emerald-600 dark:bg-emerald-600",
      )}
    >
      {state !== "unchecked" && <Icon className="size-3" strokeWidth={4} />}
    </span>
  );
}
