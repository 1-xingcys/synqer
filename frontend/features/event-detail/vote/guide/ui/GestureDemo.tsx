import { cn } from "@/lib/ui/utils";
import type { DemoFrame } from "../logic/demoFrames";

/** A hand acting out the gestures. The fingertip is at the frame's point. */
export function GestureDemo({ frame }: { frame: DemoFrame }) {
  const { isVisible, isPressed } = frame;

  return (
    <div
      className="absolute left-0 top-0"
      style={{
        transform: `translate(${frame.x}px, ${frame.y}px)`,
        transition: `transform ${frame.moveMs}ms linear`,
      }}
    >
      <div
        className={cn(
          "absolute transition-opacity duration-300",
          !isVisible && "opacity-0",
        )}
      >
        <span
          className={cn(
            "absolute -left-3.5 -top-3.5 size-7 rounded-full bg-sky-500/35 ring-2 ring-sky-500/60 transition duration-200",
            !isPressed && "scale-50 opacity-0",
          )}
        />
        <svg
          viewBox="0 0 24 27.6"
          strokeWidth={1.3}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn(
            "absolute -left-[18px] -top-1 h-[46px] w-10 max-w-none origin-[18px_4px] fill-white stroke-zinc-800 drop-shadow-md transition-transform duration-200",
            !isPressed && "translate-x-1 translate-y-1.5 scale-110",
          )}
        >
          <path d="M9 17.6V3.6a1.6 1.6 0 0 1 3.2 0V11a1.5 1.5 0 0 1 3 0v.7a1.5 1.5 0 0 1 3 0v.8a1.4 1.4 0 0 1 2.8 0V18c0 4-2.4 7-6 7h-1.6c-2.4 0-4-1-5.2-3L4.6 16.9a1.5 1.5 0 0 1 2.5-1.7Z" />
          <path fill="none" d="M12.2 11v3.4M15.2 11.7v3M18.2 12.5v2.4" />
        </svg>
      </div>
    </div>
  );
}
