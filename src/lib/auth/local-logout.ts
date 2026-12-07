/** Only an acknowledged local logout confirms that the backend cleared cookies. */
export async function confirmLocalLogout(logout: () => Promise<void>): Promise<boolean> {
  try {
    await logout();
    return true;
  } catch {
    return false;
  }
}
