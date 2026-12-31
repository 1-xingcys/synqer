import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

interface UserAvatarProps {
  name: string;
  pictureUrl?: string | null;
  className?: string;
  /** Styles the initial shown when there is no picture. */
  fallbackClassName?: string;
}

/** A person's picture, or the initial of their name. */
export function UserAvatar({
  name,
  pictureUrl,
  className,
  fallbackClassName,
}: UserAvatarProps) {
  return (
    <Avatar className={className}>
      <AvatarImage src={pictureUrl || undefined} alt={name} />
      <AvatarFallback className={fallbackClassName}>
        {name[0]?.toUpperCase() ?? "?"}
      </AvatarFallback>
    </Avatar>
  );
}
