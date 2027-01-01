"use client";

import { useCallback, useState } from "react";
import type { ModeNotice } from "../types";

/** The mode change being announced, if any. */
export function useModeNotice() {
  const [modeNotice, setModeNotice] = useState<ModeNotice | null>(null);

  const showModeNotice = useCallback(
    (notice: Omit<ModeNotice, "id">) =>
      setModeNotice((previous) => ({ ...notice, id: (previous?.id ?? 0) + 1 })),
    [],
  );
  const clearModeNotice = useCallback(() => setModeNotice(null), []);

  return { modeNotice, showModeNotice, clearModeNotice };
}
