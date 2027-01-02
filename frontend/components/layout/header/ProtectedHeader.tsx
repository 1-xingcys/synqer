"use client";

import CreateEventLink from "@/components/layout/header/CreateEventLink";
import UserMenu from "@/components/layout/header/UserMenu";
import Logo from "@/components/layout/Logo";

interface ProtectedHeaderProps {
  onMenuClick?: () => void;
  sticky?: boolean;
  showCreateEvent?: boolean;
}

/** Header for the pages behind login. */
export default function ProtectedHeader({
  onMenuClick,
  sticky = true,
  showCreateEvent = true,
}: ProtectedHeaderProps) {
  const headerPositionClass = sticky ? "sticky top-0 z-30" : "relative z-30";

  return (
    <header
      className={`h-[var(--header-height)] bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 ${headerPositionClass}`}
    >
      <div className="w-full h-full pl-2 pr-4 sm:pl-3">
        <div className="flex h-full items-center justify-between">
          <div className="flex items-center gap-1 sm:gap-2">
            <button
              onClick={onMenuClick}
              className="p-2.5 sm:px-4 sm:py-2 sm:mr-2 rounded-lg hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
              aria-label="Open menu"
            >
              <svg
                className="w-6 h-6 text-zinc-600 dark:text-zinc-400"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              </svg>
            </button>
            <Logo height={30} href="/" />
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            {showCreateEvent && <CreateEventLink />}
            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
}
