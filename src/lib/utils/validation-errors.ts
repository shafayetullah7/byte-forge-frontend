/** Map schema issues to known top-level form fields, with the last issue winning. */
export function collectKnownFieldErrors<T extends object>(
  draft: T,
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): Partial<Record<keyof T, string>> {
  const errors: Partial<Record<keyof T, string>> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === "string" && Object.hasOwn(draft, key)) {
      errors[key as keyof T] = issue.message;
    }
  }
  return errors;
}
