import { httpStatus } from "@solidjs/web";

/** Declare a missing resource status within the active SSR fallback scope. */
export function NotFoundStatus() {
  httpStatus(404);
  return null;
}
