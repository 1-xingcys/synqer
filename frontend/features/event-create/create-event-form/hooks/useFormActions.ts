"use client";

import { useCallback } from "react";
import { useRouter } from "@/i18n/routing";
import { useLiffContext } from "@/contexts/LiffContext";
import { apiFetchJson } from "@/lib/api/apiClient";
import { DEFAULT_OVERVIEW_PATH } from "@/lib/routing/eventRoutes";
import type { operations } from "@/generated/openapi";
import { CreateEventFormData } from "../types";
import { toCreateEventRequest } from "./createEventRequest";
import { getCreateEventValidationErrors } from "./useFormValidation";

interface UseFormActionsProps {
  formData: CreateEventFormData;
  hasUnsavedChanges: boolean;
  refreshValidation: () => void;
  setLoading: (loading: boolean) => void;
  setShowCancelConfirm: (show: boolean) => void;
}

type CreateEventResponse =
  operations["EventCoreController_create"]["responses"][201]["content"]["application/json"];

export function useFormActions({
  formData,
  hasUnsavedChanges,
  refreshValidation,
  setLoading,
  setShowCancelConfirm,
}: UseFormActionsProps) {
  const router = useRouter();
  const { isInClient: isInLiff, closeWindow } = useLiffContext();

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const latestErrors = getCreateEventValidationErrors(formData, new Date());

      if (latestErrors.size > 0) {
        refreshValidation();
        return;
      }

      setLoading(true);

      try {
        const result = await apiFetchJson<CreateEventResponse>("/events", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toCreateEventRequest(formData)),
        });
        router.push(`/new/success/${result.eventId}`);
      } catch (error) {
        alert(
          error instanceof Error ? error.message : "Failed to create event",
        );
      } finally {
        setLoading(false);
      }
    },
    [formData, refreshValidation, router, setLoading],
  );

  const handleCancel = useCallback(() => {
    if (hasUnsavedChanges) {
      setShowCancelConfirm(true);
      return;
    }

    const shouldCloseLiffWindow =
      typeof window !== "undefined" && isInLiff && window.history.length <= 1;
    if (shouldCloseLiffWindow) {
      void closeWindow();
      return;
    }

    router.push(DEFAULT_OVERVIEW_PATH);
  }, [closeWindow, hasUnsavedChanges, isInLiff, router, setShowCancelConfirm]);

  const confirmCancel = useCallback(async () => {
    const shouldCloseLiffWindow =
      typeof window !== "undefined" && isInLiff && window.history.length <= 1;

    setShowCancelConfirm(false);

    if (shouldCloseLiffWindow) {
      await closeWindow();
      return;
    }

    router.push(DEFAULT_OVERVIEW_PATH);
  }, [closeWindow, isInLiff, router, setShowCancelConfirm]);

  const cancelConfirmCancel = useCallback(() => {
    setShowCancelConfirm(false);
  }, [setShowCancelConfirm]);

  return {
    handleSubmit,
    handleCancel,
    confirmCancel,
    cancelConfirmCancel,
  };
}
