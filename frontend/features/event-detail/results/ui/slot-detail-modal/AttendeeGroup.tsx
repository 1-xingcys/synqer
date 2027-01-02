import type { Participant } from "@/lib/event/votes";
import { cn } from "@/lib/ui/utils";
import { AttendeeAvatar } from "../AttendeeAvatar";

const TONES = {
  available: {
    title: "text-emerald-700 dark:text-emerald-400",
    availableRatio: 1,
  },
  unavailable: {
    title: "text-[#be123c] dark:text-[#fda4af]",
    availableRatio: 0,
  },
  notVoted: {
    title: "text-amber-600 dark:text-amber-400",
    availableRatio: "notVoted",
  },
} as const;

interface AttendeeGroupProps {
  title: string;
  people: Participant[];
  tone: keyof typeof TONES;
}

/** People with the same answer. Hidden when there is nobody. */
export function AttendeeGroup({ title, people, tone }: AttendeeGroupProps) {
  if (people.length === 0) return null;

  return (
    <section>
      <h4 className={cn("mb-2 text-sm font-medium", TONES[tone].title)}>
        {title} {people.length}
      </h4>
      <ul className="-ml-1.5 flex flex-wrap gap-x-1 gap-y-3">
        {people.map((person) => (
          <li
            key={person.userId}
            className="flex w-12 flex-col items-center gap-1"
          >
            <AttendeeAvatar
              participant={person}
              availableRatio={TONES[tone].availableRatio}
            />
            <span
              title={person.displayName}
              className="w-full truncate text-center text-xs text-zinc-600 dark:text-zinc-400"
            >
              {person.displayName}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
