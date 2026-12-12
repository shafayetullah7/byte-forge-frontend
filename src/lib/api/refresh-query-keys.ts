import { revalidate } from "@solidjs/router";

/** A committed write remains successful even if a subsequent read fails. */
export async function refreshQueryKeys(keys: readonly string[]): Promise<void> {
  try {
    await revalidate([...new Set(keys)]);
  } catch (error) {
    if (import.meta.env.DEV) console.warn("[API] Cache refresh failed", error);
  }
}
