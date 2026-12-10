"use client"

import { setAdhkarProgressSettings } from "@/lib/utils/adhkar-progress"
import type { RotationSettings } from "@/lib/utils/rotation"

/**
 * Pushes the server-loaded rotation settings into the adhkar progress module
 * so period resets (morning/evening) use the same admin-configured slot
 * boundaries the rest of the UI renders with. Renders nothing.
 *
 * Runs during render, not in an effect: passive effects run child-first, so
 * an effect here would fire *after* AdhkarMobileLanding's mount effect had
 * already read progress with the default boundaries. The layout renders
 * before every descendant, making this deterministic and idempotent.
 */
export function AdhkarProgressSettings({ settings }: { settings: RotationSettings }) {
  setAdhkarProgressSettings(settings)
  return null
}
