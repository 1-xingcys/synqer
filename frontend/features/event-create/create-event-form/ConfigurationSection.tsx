"use client";

import { useTranslations } from "next-intl";
import { useLocale } from "next-intl";
import { AlertCircle, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TimePicker } from "@/components/ui/TimePicker";
import { CandidateDateCalendar } from "./CandidateDateCalendar";
import { useFormStateContext } from "./CreateEventFormContext";
import { useDateTimeFields } from "./hooks/useDateTimeFields";
import { isAllDayForm } from "./hooks/utils";
import { ValidationError } from "./hooks/useFormValidation";
import { VotingDeadlineFields } from "./VotingDeadlineFields";
import { MAX_CANDIDATE_DATES } from "./types";
import { todayInZone } from "@/lib/time";
import { useTap } from "@/lib/ui/useTap";
import { cn } from "@/lib/ui/utils";
import { formatWeekdayLabel, getOrderedWeekdays } from "@/lib/event/event-time";

const ALL_DAY_SWITCH_ID = "all-day-event";

export function ConfigurationSection() {
  const t = useTranslations();
  const locale = useLocale();

  const {
    state: { formData, setFormData },
    validation: { errors },
  } = useFormStateContext();

  const {
    handleDatesChange,
    handleAllDayChange,
    handleStartTimeChange,
    handleEndTimeChange,
    handleTimeZoneChange,
    handleVotingDeadlineEnabledChange,
    handleVotingDeadlineDateChange,
    handleVotingDeadlineTimeChange,
  } = useDateTimeFields(setFormData);

  // Same source as the form validation, so the picker never offers a day the
  // validator rejects (or hides one it would accept) in a foreign time zone.
  const today = todayInZone(formData.timeZone);
  const orderedWeekdays = getOrderedWeekdays(locale);
  const isRecurring = formData.eventType === "RECURRING";
  const isAllDay = isAllDayForm(formData);

  const supportedTimeZones =
    typeof Intl.supportedValuesOf === "function"
      ? Intl.supportedValuesOf("timeZone")
      : [
          "Asia/Taipei",
          "Asia/Tokyo",
          "Asia/Shanghai",
          "America/New_York",
          "Europe/London",
        ];
  const timeZoneOptions = supportedTimeZones.includes(formData.timeZone)
    ? supportedTimeZones
    : [formData.timeZone, ...supportedTimeZones];

  const hasTimeError = errors.has(ValidationError.StartTimeAfterEndTime);
  const hasValidDateCount =
    !errors.has(ValidationError.DatesRequired) &&
    !errors.has(ValidationError.TooManyDates);
  const dateErrorMessage = errors.has(ValidationError.TooManyDates)
    ? t("createEvent.configuration.tooManyDatesError", {
        max: MAX_CANDIDATE_DATES,
      })
    : errors.has(ValidationError.DateInPast)
      ? t("createEvent.configuration.dateInPastError")
      : null;
  const hasWeekdayError = errors.has(ValidationError.WeekdaysRequired);
  const VotingDeadlineErrorMessage = errors.has(
    ValidationError.DeadlineRequired,
  )
    ? t("createEvent.votingDeadline.errorRequired")
    : null;

  const toggleWeekday = (weekday: (typeof orderedWeekdays)[number]) => {
    setFormData((prev) => ({
      ...prev,
      weekdays: prev.weekdays.includes(weekday)
        ? prev.weekdays.filter((item) => item !== weekday)
        : [...prev.weekdays, weekday],
    }));
  };

  const tapWeekday = useTap(toggleWeekday);

  return (
    <div className="rounded-lg py-6 lg:px-6 bg-white dark:bg-zinc-900 relative">
      <div className="flex items-start gap-6">
        {/* Step Number */}
        <div className="shrink-0 flex flex-col items-center relative z-10">
          <div className="w-7 h-7 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-sm">
            2
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 space-y-4">
          <div>
            <h2 className="text-base font-semibold text-foreground mb-1">
              {t("createEvent.configuration.title")}
            </h2>
          </div>

          <div className="space-y-2">
            {!isRecurring ? (
              <div className="space-y-2 pb-2">
                <div className="flex items-center justify-between gap-2">
                  <Label>{t("createEvent.configuration.candidateDates")}</Label>
                  <span
                    className={cn(
                      "text-xs sm:text-sm",
                      hasValidDateCount
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-destructive",
                    )}
                    aria-live="polite"
                  >
                    {t("createEvent.configuration.candidateDatesSelected", {
                      count: formData.dates.length,
                    })}
                  </span>
                </div>
                <CandidateDateCalendar
                  dates={formData.dates}
                  today={today}
                  onChange={handleDatesChange}
                />
                {dateErrorMessage && (
                  <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                    <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                    <p className="text-sm text-destructive">
                      {dateErrorMessage}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <Label>{t("createEvent.configuration.weekdays")}</Label>
                <div className="grid grid-cols-7 gap-1 sm:grid-cols-7">
                  {orderedWeekdays.map((weekday) => {
                    const isSelected = formData.weekdays.includes(weekday);

                    return (
                      <Button
                        key={weekday}
                        type="button"
                        variant={isSelected ? "default" : "outline"}
                        className={cn(
                          "h-8 duration-75",
                          !isSelected && "text-muted-foreground",
                        )}
                        {...tapWeekday(weekday)}
                      >
                        {formatWeekdayLabel(
                          weekday,
                          locale,
                          locale.startsWith("zh") ? "narrow" : "short",
                        )}
                      </Button>
                    );
                  })}
                </div>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between gap-4">
                <Label>{t("createEvent.configuration.dailyTimeWindow")}</Label>
                {!isRecurring && (
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor={ALL_DAY_SWITCH_ID}
                      className="cursor-pointer"
                    >
                      {t("createEvent.configuration.allDay")}
                    </Label>
                    <Switch
                      id={ALL_DAY_SWITCH_ID}
                      checked={isAllDay}
                      onCheckedChange={handleAllDayChange}
                    />
                  </div>
                )}
              </div>
              {/* Stays mounted so the height animates and the times survive. */}
              <div
                className={cn(
                  "grid transition-all duration-300 ease-in-out motion-reduce:transition-none",
                  isAllDay
                    ? "grid-rows-[0fr] opacity-0"
                    : "grid-rows-[1fr] opacity-100",
                )}
                inert={isAllDay}
              >
                <div className="overflow-hidden">
                  <div className="pt-2">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 min-w-0">
                        <TimePicker
                          value={formData.startTime}
                          onChange={handleStartTimeChange}
                          type="start"
                          hasError={hasTimeError}
                          ariaLabel={t(
                            "createEvent.configuration.dailyTimeWindowStartAria",
                          )}
                        />
                      </div>
                      <ArrowRight
                        className="w-4 h-4 shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <div className="flex-1 min-w-0">
                        <TimePicker
                          value={formData.endTime}
                          onChange={handleEndTimeChange}
                          type="end"
                          hasError={hasTimeError}
                          ariaLabel={t(
                            "createEvent.configuration.dailyTimeWindowEndAria",
                          )}
                        />
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Time Zone */}
          <div className="space-y-1.5">
            <Label>{t("createEvent.configuration.timeZone")}</Label>
            <Select
              value={formData.timeZone}
              onValueChange={handleTimeZoneChange}
            >
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {timeZoneOptions.map((tz) => (
                  <SelectItem key={tz} value={tz}>
                    {tz}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Voting Deadline */}
          <VotingDeadlineFields
            enabled={formData.votingDeadlineEnabled}
            date={formData.votingDeadline}
            time={formData.votingDeadlineTime}
            enableLabel={t("createEvent.votingDeadline.enable")}
            dateLabel={t("createEvent.votingDeadline.date")}
            timeLabel={t("createEvent.votingDeadline.time")}
            datePlaceholder={t("createEvent.configuration.selectDate")}
            timePlaceholder={t("createEvent.configuration.selectTime")}
            errorMessage={VotingDeadlineErrorMessage}
            onEnabledChange={handleVotingDeadlineEnabledChange}
            onDateChange={handleVotingDeadlineDateChange}
            onTimeChange={handleVotingDeadlineTimeChange}
          />

          {/* Time Error Message */}
          {hasTimeError && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">
                {t("createEvent.configuration.timeError")}
              </p>
            </div>
          )}

          {hasWeekdayError && (
            <div className="flex items-start gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
              <p className="text-sm text-destructive">
                {t("createEvent.configuration.weekdaysError")}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
