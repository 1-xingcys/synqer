import type { ReactNode } from "react";
import { cn } from "@/lib/ui/utils";

const TONES = {
  neutral:
    "border-zinc-200 bg-zinc-50 text-zinc-600 dark:border-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300",
  info: "border-sky-200 bg-sky-50 text-sky-800 dark:border-sky-800 dark:bg-sky-900/20 dark:text-sky-200",
  success:
    "border-emerald-200 bg-emerald-50 font-medium text-emerald-800 dark:border-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-200",
  error:
    "border-rose-200 bg-rose-50 text-rose-800 dark:border-rose-700 dark:bg-rose-900/20 dark:text-rose-200",
};

export type StatusBarTone = keyof typeof TONES;

interface StatusBarFrameProps {
  isOpen: boolean;
  tone: StatusBarTone;
  message: string;
  /** A second line, which makes the message above it stand out. */
  detail?: string;
  action?: ReactNode;
}

/**
 * Opens and closes smoothly, and changes colour in place. One height with or
 * without an action, so the grid below stays put.
 */
export function StatusBarFrame({
  isOpen,
  tone,
  message,
  detail,
  action,
}: StatusBarFrameProps) {
  return (
    <div
      inert={!isOpen}
      className={cn(
        "grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none",
        isOpen ? "grid-rows-[1fr]" : "grid-rows-[0fr] opacity-0",
      )}
    >
      <div className="min-h-0 overflow-hidden">
        <div className="sm:pt-2">
          <div
            className={cn(
              "flex min-h-12 items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs transition-colors duration-500 sm:min-h-14 sm:px-4 sm:py-2.5 sm:text-sm",
              TONES[tone],
            )}
          >
            <p
              key={message}
              className="animate-in fade-in slide-in-from-left-3 duration-500 motion-reduce:animate-none"
            >
              {detail ? (
                <>
                  <strong className="block font-semibold leading-tight">
                    {message}
                  </strong>
                  <span className="block leading-tight sm:text-xs">
                    {detail}
                  </span>
                </>
              ) : (
                message
              )}
            </p>
            {action}
          </div>
        </div>
      </div>
    </div>
  );
}
