"use client";

import { useMemo, useState, useRef, useEffect } from "react";
import { useLocale, useTranslations } from "next-intl";
import { cn } from "@/lib/ui/utils";
import type { GridAxisColumn } from "../types";
import { formatAxisPageRange } from "../axisLabels";

interface DatePaginationProps {
  columns: GridAxisColumn[];
  currentPage: number;
  datesPerPage: number;
  onPageChange: (page: number) => void;
  /** Draws attention to the next page. */
  nextHighlight?: "steady" | "pulsing";
}

const pageButtonClass = (highlight?: DatePaginationProps["nextHighlight"]) =>
  cn(
    "flex items-center gap-1 px-2 sm:px-3 py-1.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
    highlight
      ? "bg-sky-600 text-white hover:bg-sky-700"
      : "text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800 hover:bg-zinc-200 dark:hover:bg-zinc-700",
    highlight === "pulsing" && "animate-attention",
  );

export function DatePagination({
  columns: axisColumns,
  currentPage,
  datesPerPage,
  onPageChange,
  nextHighlight,
}: DatePaginationProps) {
  const locale = useLocale();
  const t = useTranslations("timeGrid");
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const totalPages = Math.ceil(axisColumns.length / datesPerPage);

  // Page indices for the dropdown; each row labels itself from axisColumns.
  const pageRanges = useMemo(
    () => Array.from({ length: totalPages }, (_, pageIdx) => ({ pageIdx })),
    [totalPages],
  );

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };

    if (isDropdownOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isDropdownOpen]);

  if (totalPages <= 0) return null;

  const handlePageSelect = (pageIdx: number) => {
    onPageChange(pageIdx);
    setIsDropdownOpen(false);
  };

  return (
    <div className="flex items-center justify-between gap-2 sm:gap-4">
      {/* Previous button */}
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 0}
        aria-label={t("previousPage")}
        className={pageButtonClass()}
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 19l-7-7 7-7"
          />
        </svg>
        <span className="hidden sm:inline">{t("previousPage")}</span>
      </button>

      {/* Page indicator with dropdown */}
      <div className="flex items-center gap-1.5" ref={dropdownRef}>
        <div className="relative">
          <button
            onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            className={`flex items-center gap-1 px-2 py-1 rounded-md transition-all text-xs sm:text-sm ${
              isDropdownOpen
                ? "bg-blue-100 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400"
                : "hover:bg-zinc-100 dark:hover:bg-zinc-800 text-zinc-700 dark:text-zinc-300"
            }`}
          >
            <span className="font-medium">
              {formatAxisPageRange(
                axisColumns[currentPage * datesPerPage],
                axisColumns[
                  Math.min(
                    currentPage * datesPerPage + datesPerPage - 1,
                    axisColumns.length - 1,
                  )
                ],
                locale,
              )}
            </span>
            <svg
              className={`w-3 h-3 text-zinc-400 transition-transform ${isDropdownOpen ? "rotate-180" : ""}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 9l-7 7-7-7"
              />
            </svg>
          </button>

          {/* Dropdown menu */}
          {isDropdownOpen && (
            <div className="absolute top-full left-1/2 -translate-x-1/2 mt-1 z-50 bg-white dark:bg-zinc-800 rounded-lg shadow-lg border border-zinc-200 dark:border-zinc-700 py-0.5 max-h-[240px] overflow-y-auto">
              {pageRanges.map(({ pageIdx }) => (
                <button
                  key={pageIdx}
                  onClick={() => handlePageSelect(pageIdx)}
                  className={`w-full px-3 py-1.5 text-xs sm:text-sm text-left transition-colors flex items-center justify-between gap-2 whitespace-nowrap ${
                    pageIdx === currentPage
                      ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400"
                      : "hover:bg-zinc-50 dark:hover:bg-zinc-700/50 text-zinc-600 dark:text-zinc-300"
                  }`}
                >
                  <span>
                    {formatAxisPageRange(
                      axisColumns[pageIdx * datesPerPage],
                      axisColumns[
                        Math.min(
                          pageIdx * datesPerPage + datesPerPage - 1,
                          axisColumns.length - 1,
                        )
                      ],
                      locale,
                    )}
                  </span>
                  {pageIdx === currentPage && (
                    <svg
                      className="w-3.5 h-3.5 text-blue-500 shrink-0"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Page number - outside of button */}
        <span className="text-xs text-zinc-400 dark:text-zinc-500">
          {currentPage + 1}/{totalPages}
        </span>
      </div>

      {/* Next button */}
      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages - 1}
        aria-label={t("nextPage")}
        className={pageButtonClass(nextHighlight)}
      >
        <span className="hidden sm:inline">{t("nextPage")}</span>
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M9 5l7 7-7 7"
          />
        </svg>
      </button>
    </div>
  );
}
