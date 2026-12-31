import type { LucideIcon } from "lucide-react";
import { UserAvatar } from "@/components/ui/UserAvatar";
import { cn } from "@/lib/ui/utils";

export interface Person {
  userId: string;
  name: string;
  pictureUrl?: string;
}

const MUTED = {
  title: "text-gray-500 dark:text-zinc-400",
  row: "bg-gray-50 dark:bg-zinc-800/50",
  avatar: "from-gray-300 to-gray-400 dark:from-zinc-600 dark:to-zinc-700",
  name: "text-gray-600 dark:text-zinc-400",
};

const TONES = {
  available: {
    title: "text-emerald-700 dark:text-emerald-400",
    row: "bg-emerald-50 dark:bg-emerald-900/20",
    avatar: "from-emerald-400 to-emerald-600",
    name: "font-medium text-zinc-900 dark:text-zinc-100",
  },
  unavailable: {
    title: "text-[#be123c] dark:text-[#fda4af]",
    row: "bg-[#fff1f2] dark:bg-[#88133740]",
    avatar: "from-[#fb7185] to-[#e11d48]",
    name: "text-[#9f1239] dark:text-[#fecdd3]",
  },
  notVoted: { ...MUTED, title: "text-amber-600 dark:text-amber-400" },
  muted: MUTED,
};

interface PeopleSectionProps {
  icon: LucideIcon;
  title: string;
  people: Person[];
  tone: keyof typeof TONES;
  /** Shown when nobody is listed. Without it an empty section is hidden. */
  emptyText?: string;
  className?: string;
}

/** A heading with a count, and one row per person. */
export function PeopleSection({
  icon: Icon,
  title,
  people,
  tone,
  emptyText,
  className,
}: PeopleSectionProps) {
  if (people.length === 0 && !emptyText) return null;
  const styles = TONES[tone];

  return (
    <div className={className}>
      <h4
        className={cn(
          "flex items-center gap-2 text-sm font-medium mb-3",
          styles.title,
        )}
      >
        <Icon className="w-4 h-4" />
        {title} ({people.length})
      </h4>
      {people.length === 0 ? (
        <p className="text-sm text-gray-500 dark:text-zinc-400 py-2">
          {emptyText}
        </p>
      ) : (
        <div className="space-y-2">
          {people.map((person) => (
            <div
              key={person.userId}
              className={cn(
                "flex items-center gap-3 p-2 rounded-lg",
                styles.row,
              )}
            >
              <UserAvatar
                name={person.name}
                pictureUrl={person.pictureUrl}
                fallbackClassName={cn(
                  "bg-linear-to-br text-white text-sm font-semibold",
                  styles.avatar,
                )}
              />
              <span className={cn("text-sm", styles.name)}>{person.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
