import { UserAvatar } from "@/components/ui/UserAvatar";
import type { Participant } from "@/lib/event/votes";

const RADIUS = 17;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

interface AttendeeAvatarProps {
  participant: Participant;
  /** How much they can make, drawn as the green part of the ring. */
  availableRatio: number | "notVoted";
}

export function AttendeeAvatar({
  participant,
  availableRatio,
}: AttendeeAvatarProps) {
  return (
    <span className="relative flex size-9 shrink-0 items-center justify-center">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        strokeWidth={2}
        className="absolute inset-0 -rotate-90"
        aria-hidden
      >
        {availableRatio === "notVoted" ? (
          <circle
            cx={18}
            cy={18}
            r={RADIUS}
            strokeDasharray="4 4"
            className="stroke-zinc-300 dark:stroke-zinc-600"
          />
        ) : (
          <>
            <circle
              cx={18}
              cy={18}
              r={RADIUS}
              className="stroke-[#fda4af] dark:stroke-[#be123c]"
            />
            {availableRatio > 0 && (
              <circle
                cx={18}
                cy={18}
                r={RADIUS}
                strokeDasharray={`${availableRatio * CIRCUMFERENCE} ${CIRCUMFERENCE}`}
                className="stroke-emerald-500"
              />
            )}
          </>
        )}
      </svg>
      <UserAvatar
        name={participant.displayName}
        pictureUrl={participant.pictureUrl}
        className="size-7"
        fallbackClassName="text-xs font-medium text-zinc-600 dark:text-zinc-300"
      />
    </span>
  );
}
