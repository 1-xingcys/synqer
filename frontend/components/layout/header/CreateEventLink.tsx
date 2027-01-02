import { useTranslations } from "next-intl";
import { CalendarPlus } from "lucide-react";
import { Link } from "@/i18n/routing";

/**
 * Tinted with the logo's blues and never solid, so the page's own main button
 * stays the strongest one. The label gives way on very narrow screens.
 */
export default function CreateEventLink() {
  const t = useTranslations("header");

  return (
    <Link
      href="/new"
      aria-label={t("createEvent")}
      // The ::after stretches the tap area to 44px.
      className="relative flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-linear-to-r from-[#f3f5fc] to-[#f0f7fd] px-3 text-sm font-semibold whitespace-nowrap text-[#4a62ab] no-underline inset-ring inset-ring-[#dfe7f6] transition-[filter,scale] after:absolute after:-inset-1 hover:brightness-95 active:scale-95 motion-reduce:transition-none dark:from-[#2a3250] dark:to-[#20384f] dark:text-[#c3d4f7] dark:inset-ring-transparent dark:hover:brightness-110"
    >
      <CalendarPlus className="size-[18px]" aria-hidden />
      <span className="max-[359px]:hidden">{t("createEvent")}</span>
    </Link>
  );
}
