"use client";

import { useEffect, useRef, useState, type Ref } from "react";
import { useTranslations } from "next-intl";
import { Check, Copy, Share, Share2, X } from "lucide-react";
import type { TimeGranularity } from "@/types/event";
import { ShareOption, ShareSheet } from "@/components/ui/ShareSheet";
import { ResultsAvailabilityMode } from "../types";
import { ToolsMenuPanel } from "@/features/event-detail/ToolsMenuPanel";

interface ResultsGridToolsMenuProps {
  triggerRef?: Ref<HTMLButtonElement>;
  mode: ResultsAvailabilityMode;
  onModeChange: (mode: ResultsAvailabilityMode) => void;
  /** Omit when the layout has no slot size to choose. */
  granularity?: {
    value: TimeGranularity;
    onChange: (granularity: TimeGranularity) => void;
  };
  getShareableLink: () => string;
  onCopyShareLink: () => void;
  linkCopied: boolean;
  onOpenGuide: () => void;
}

const GRANULARITY_ITEMS: { value: TimeGranularity; labelKey: string }[] = [
  { value: 15, labelKey: "view15min" },
  { value: 30, labelKey: "view30min" },
  { value: 60, labelKey: "view1hr" },
];

export function ResultsGridToolsMenu({
  triggerRef,
  mode,
  onModeChange,
  granularity,
  getShareableLink,
  onCopyShareLink,
  linkCopied,
  onOpenGuide,
}: ResultsGridToolsMenuProps) {
  const tJoined = useTranslations("joined");
  const [isOpen, setIsOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const openShareModal = () => {
    setIsOpen(false);
    setIsShareModalOpen(true);
  };

  const handleWebShare = async () => {
    if (typeof navigator === "undefined" || !navigator.share) return;
    try {
      await navigator.share({
        title: tJoined("results.shareModalTitle"),
        url: getShareableLink(),
      });
      setIsShareModalOpen(false);
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return;
      }
    }
  };

  const canWebShare =
    typeof navigator !== "undefined" && typeof navigator.share === "function";

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        onClick={() => setIsOpen((v) => !v)}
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

      <ToolsMenuPanel isOpen={isOpen}>
        <div className="px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          {tJoined("mobileTools.mode")}
        </div>
        <button
          onClick={() => {
            onModeChange("available");
            setIsOpen(false);
          }}
          className={`w-full px-3 py-2 text-xs sm:text-sm flex items-center justify-between ${
            mode === "available"
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300"
              : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
          }`}
        >
          <span>{tJoined("results.availableParticipants")}</span>
          {mode === "available" && <Check className="w-4 h-4" />}
        </button>
        <button
          onClick={() => {
            onModeChange("unavailable");
            setIsOpen(false);
          }}
          className={`w-full px-3 py-2 text-xs sm:text-sm flex items-center justify-between ${
            mode === "unavailable"
              ? "bg-[#fff1f2] text-[#be123c] dark:bg-[#8813374D] dark:text-[#fda4af]"
              : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
          }`}
        >
          <span>{tJoined("results.unavailableParticipants")}</span>
          {mode === "unavailable" && <X className="w-4 h-4" />}
        </button>

        <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />

        {granularity && (
          <>
            <div className="px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
              {tJoined("mobileTools.view")}
            </div>
            {GRANULARITY_ITEMS.map((item) => (
              <button
                key={item.value}
                onClick={() => {
                  granularity.onChange(item.value);
                  setIsOpen(false);
                }}
                className={`w-full px-3 py-2 text-xs sm:text-sm flex items-center justify-between ${
                  granularity.value === item.value
                    ? "bg-blue-50 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
                    : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
                }`}
              >
                <span>{tJoined(`mobileTools.${item.labelKey}`)}</span>
                {granularity.value === item.value && (
                  <Check className="w-4 h-4" />
                )}
              </button>
            ))}

            <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />
          </>
        )}

        <div className="px-3 py-1 text-[10px] sm:text-[11px] font-semibold uppercase tracking-wide text-zinc-400 dark:text-zinc-500">
          {tJoined("results.shareViaSystem")}
        </div>
        <button
          onClick={() => {
            openShareModal();
          }}
          className={`w-full px-3 py-2 text-left text-xs sm:text-sm flex items-center gap-2 ${
            isShareModalOpen
              ? "text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-900/20"
              : "text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40"
          }`}
        >
          <Share2 className="w-4 h-4" />
          <span>{tJoined("results.shareCurrentView")}</span>
        </button>

        <div className="my-1 border-t border-zinc-200 dark:border-zinc-700" />
        <button
          onClick={() => {
            onOpenGuide();
            setIsOpen(false);
          }}
          className="w-full px-3 py-2 text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-700/40 text-left"
        >
          {tJoined("resultsGuide.open")}
        </button>
      </ToolsMenuPanel>

      <ShareSheet
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        title={tJoined("results.shareModalTitle")}
        closeLabel={tJoined("results.close")}
      >
        <ShareOption
          icon={
            linkCopied ? (
              <Check className="w-4 h-4" />
            ) : (
              <Copy className="w-4 h-4" />
            )
          }
          label={
            linkCopied
              ? tJoined("results.linkCopied")
              : tJoined("results.copyLink")
          }
          tone={linkCopied ? "success" : "default"}
          onClick={onCopyShareLink}
        />

        <ShareOption
          icon={<Share className="w-4 h-4" />}
          label={tJoined("results.shareViaSystem")}
          disabled={!canWebShare}
          onClick={() => void handleWebShare()}
        />
      </ShareSheet>
    </div>
  );
}
