"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import { LINE_BUTTON_TONE, PRIMARY_BUTTON } from "../buttonStyles";
import type { InviteStatus } from "./useOfficialAccountInvite";

interface OfficialAccountInviteProps {
  status: Exclude<InviteStatus, "hidden">;
  onAdd: () => void;
  onClose: () => void;
}

/** What a host sees after sharing, in place of the share card. */
export function OfficialAccountInvite({
  status,
  onAdd,
  onClose,
}: OfficialAccountInviteProps) {
  const t = useTranslations("createEvent.success.officialAccount");
  const isAdded = status === "added";

  return (
    <div className="w-full text-center animate-in fade-in slide-in-from-bottom-4 duration-500 motion-reduce:animate-none">
      <span className="mx-auto flex size-13 items-center justify-center rounded-full bg-emerald-600 text-white">
        <Check className="size-7" strokeWidth={2.5} aria-hidden />
      </span>
      <h1 className="mt-4 text-2xl font-bold tracking-tight text-foreground">
        {t("sent")}
      </h1>

      <div
        className="mt-6 rounded-xl border bg-card p-5 shadow-sm"
        aria-live="polite"
      >
        <span className="mx-auto flex size-14 items-center justify-center rounded-full border bg-white">
          <Image src="/synqer.png" alt="" width={36} height={36} />
        </span>
        <h2 className="mt-3 text-base font-semibold text-foreground">
          {t(isAdded ? "addedTitle" : "title")}
        </h2>
        <p className="mt-1 text-sm text-balance text-muted-foreground">
          {t(isAdded ? "addedDetail" : "detail")}
        </p>
        {!isAdded && (
          <button
            type="button"
            onClick={onAdd}
            className={`mt-4 ${PRIMARY_BUTTON} ${LINE_BUTTON_TONE}`}
          >
            {t("add")}
          </button>
        )}
        {status === "failed" && (
          <p className="mt-3 text-sm text-rose-600 dark:text-rose-400">
            {t("failed")}
          </p>
        )}
      </div>

      <button
        type="button"
        onClick={onClose}
        className="mt-3 min-h-11 px-4 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        {t(isAdded ? "done" : "skip")}
      </button>
    </div>
  );
}
