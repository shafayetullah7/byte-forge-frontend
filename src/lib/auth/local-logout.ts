/** Only an acknowledged local logout confirms that the backend cleared cookies. */
export async function confirmLocalLogout(logout: () => Promise<void>): Promise<boolean> {
  try {
    await logout();
    return true;
  } catch {
    return false;
  }
}

/** Discard the entire active client cache at an acknowledged identity boundary. */
export function clearAfterConfirmedLogout(success: boolean, clear: () => void): boolean {
  if (success) clear();
  return success;
}
