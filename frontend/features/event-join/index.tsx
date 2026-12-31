"use client";

import { useTranslations } from "next-intl";
import { useEventJoin } from "./useEventJoin";
import { DeletedEventView } from "@/components/event/DeletedEventView";
import { EventErrorView } from "@/components/event/EventErrorView";
import { LoadingState } from "@/components/ui/loading-state";
import { DEFAULT_OVERVIEW_PATH } from "@/lib/routing/eventRoutes";

interface EventJoinPageProps {
  eventId: string;
}

/**
 * Landing page for a bare event link, which is where the shared LINE flex
 * button points. Nobody is asked to confirm anything: a stranger is enrolled
 * on arrival and forwarded to the tab the link promised.
 */
export default function EventJoinPage({ eventId }: EventJoinPageProps) {
  const t = useTranslations();
  const { eventInfo, loading, error, joinError, retryJoin } =
    useEventJoin(eventId);

  if (loading) {
    return (
      <LoadingState
        label={t("common.loading")}
        viewport="section"
        textSize="base"
      />
    );
  }

  if (eventInfo?.isDeleted) {
    return (
      <DeletedEventView
        backHref={DEFAULT_OVERVIEW_PATH}
        backLabel={t("joined.backToJoined")}
        translationPrefix="eventJoin"
        showDashboardButton
      />
    );
  }

  if (error || !eventInfo) {
    return <EventErrorView error={error} />;
  }

  if (joinError) {
    return <EventErrorView error={joinError} onRetry={retryJoin} />;
  }

  // Joining, or the redirect that follows it, is in flight.
  return (
    <LoadingState
      label={t("common.loading")}
      viewport="section"
      textSize="base"
    />
  );
}
