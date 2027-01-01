"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { useTranslations } from "next-intl";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/ui/utils";
import { VoteMode } from "@/types/event";
import type { EventSlotUnit, TimeGranularity } from "@/types/event";

interface GridToolsMenuProps {
  triggerRef: Ref<HTMLButtonElement>;
  modesRef: Ref<HTMLDivElement>;
  /** Keeps the menu open while the guide points at it. */
  isShownByGuide: boolean;
  slotUnit: EventSlotUnit;
  voteMode: VoteMode;
  onModeChange: (mode: VoteMode) => void;
  /** Omit when the layout has no slot size to choose. */
  granularity?: {
    value: TimeGranularity;
    onChange: (granularity: TimeGranularity) => void;
  };
  onSelectAll: () => void;
  onClearSelection: () => void;
  onOpenGuide: () => void;
  /** Omit when the event does not support Google Calendar conflicts. */
  googleCalendar?: {
    status: { connected: boolean; googleEmail?: string } | null;
    onOpenPanel: () => void;
    onDisconnect: () => Promise<void>;
  };
}

const GRANULARITY_ITEMS: { value: TimeGranularity; label: string }[] = [
  { value: 15, label: "view15min" },
  { value: 30, label: "view30min" },
  { value: 60, label: "view1hr" },
];

export function GridToolsMenu({
  triggerRef,
  modesRef,
  isShownByGuide,
  slotUnit,
  voteMode,
  onModeChange,
  granularity,
  onSelectAll,
  onClearSelection,
  onOpenGuide,
  googleCalendar,
}: GridToolsMenuProps) {
  const tJoined = useTranslations("joined");
  const [isOpenedByUser, setIsOpenedByUser] = useState(false);
  const isOpen = isOpenedByUser || isShownByGuide;
  // Outlives isOpen until the closing animation ends.
  const [isRendered, setIsRendered] = useState(isOpen);
  if (isOpen && !isRendered) setIsRendered(true);
  const containerRef = useRef<HTMLDivElement>(null);
  const isGoogleCalendarConnected = Boolean(googleCalendar?.status?.connected);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpenedByUser(false);
      }
    };

    if (isOpenedByUser) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpenedByUser]);

  const modeButtons = (
    <>
      <button
        onClick={() => {
          onModeChange(VoteMode.AVAILABLE);
          setIsOpenedByUser(false);
        }}
        className={`w-full px-3 py-2 text-xs sm:text-sm flex items-center justify-between ${
          voteMode === VoteMode.AVAILABLE
            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
            : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
        }`}
      >
        <span>{tJoined("voteModeAvailable", { unit: slotUnit })}</span>
        {voteMode === VoteMode.AVAILABLE && <Check className="w-4 h-4" />}
      </button>
      <button
        onClick={() => {
          onModeChange(VoteMode.UNAVAILABLE);
          setIsOpenedByUser(false);
        }}
        className={`w-full px-3 py-2 text-xs sm:text-sm flex items-center justify-between ${
          voteMode === VoteMode.UNAVAILABLE
            ? "bg-[#fff1f2] text-[#be123c] dark:bg-[#8813374D] dark:text-[#fda4af]"
            : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
        }`}
      >
        <span>{tJoined("voteModeUnavailable", { unit: slotUnit })}</span>
        {voteMode === VoteMode.UNAVAILABLE && <X className="w-4 h-4" />}
      </button>
    </>
  );

  const granularityButtons = GRANULARITY_ITEMS.map((item) => (
    <button
      key={item.value}
      onClick={() => {
        granularity?.onChange(item.value);
        setIsOpenedByUser(false);
      }}
      className={`w-full px-3 py-2 text-xs sm:text-sm flex items-center justify-between ${
        granularity?.value === item.value
          ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
          : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
      }`}
    >
      <span>{tJoined(`mobileTools.${item.label}`)}</span>
      {granularity?.value === item.value && <Check className="w-4 h-4" />}
    </button>
  ));

  const quickActionButtons = (
    <>
      <button
        onClick={() => {
          onSelectAll();
          setIsOpenedByUser(false);
        }}
        className={`w-full px-3 py-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40 text-left`}
      >
        {tJoined("selectAll")}
      </button>
      <button
        onClick={() => {
          onClearSelection();
          setIsOpenedByUser(false);
        }}
        className={`w-full px-3 py-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40 text-left`}
      >
        {tJoined("clearSelection")}
      </button>
    </>
  );

  const integrationButtons = !isGoogleCalendarConnected ? (
    <button
      onClick={() => {
        googleCalendar?.onOpenPanel();
        setIsOpenedByUser(false);
      }}
      className={`w-full px-3 py-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40 text-left`}
    >
      {tJoined("googleCalendar.connect")}
    </button>
  ) : (
    <>
      <button
        onClick={() => {
          googleCalendar?.onOpenPanel();
          setIsOpenedByUser(false);
        }}
        className={`w-full px-3 py-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40 text-left`}
      >
        {tJoined("googleCalendar.settings")}
      </button>
      <button
        onClick={() => {
          void googleCalendar?.onDisconnect();
          setIsOpenedByUser(false);
        }}
        className="w-full px-3 py-2 text-left text-xs sm:text-sm text-[#be123c] dark:text-[#fda4af] hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
      >
        {tJoined("googleCalendar.disconnect")}
      </button>
    </>
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        onClick={() => setIsOpenedByUser((v) => !v)}
        className={`h-8 px-2.5 rounded-lg border transition-colors inline-flex items-center gap-1.5 ${
          isOpen
            ? "bg-blue-100 border-blue-300 text-blue-600 dark:bg-blue-900/30 dark:border-blue-700 dark:text-blue-400"
            : "bg-zinc-100 border-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-300"
        }`}
        aria-label={tJoined("mobileTools.open")}
      >
        <svg
          className="w-4 h-4 shrink-0"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M4 6h16M7 12h10M10 18h4"
          />
        </svg>
        <span className="hidden sm:block text-xs sm:text-sm font-medium">
          {tJoined("mobileTools.tools")}
        </span>
      </button>

      {isRendered && (
        <div
          inert={!isOpen}
          onAnimationEnd={() => {
            if (!isOpen) setIsRendered(false);
          }}
          className={cn(
            // No duration rather than no animation, so that it still ends.
            "absolute right-0 top-full mt-1 z-50 w-64 origin-top-right motion-reduce:duration-0 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-1",
            isOpen
              ? "animate-in fade-in zoom-in-50 duration-300 ease-out"
              : "animate-out fade-out zoom-out-50 fill-mode-forwards duration-150 ease-in",
          )}
        >
          <div ref={modesRef}>
            <div className="px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              {tJoined("mobileTools.mode")}
            </div>
            {modeButtons}
          </div>

          <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />

          {granularity && (
            <>
              <div className="px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                {tJoined("mobileTools.view")}
              </div>
              {granularityButtons}

              <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />
            </>
          )}

          <div className="px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
            {tJoined("mobileTools.quickActions")}
          </div>
          {quickActionButtons}

          {googleCalendar && (
            <>
              <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />

              <div className="px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
                {tJoined("mobileTools.integration")}
              </div>
              {integrationButtons}
            </>
          )}

          <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />
          <button
            onClick={() => {
              onOpenGuide();
              setIsOpenedByUser(false);
            }}
            className="w-full px-3 py-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40 text-left"
          >
            {tJoined("voteGuide.open")}
          </button>
        </div>
      )}
    </div>
  );
}
