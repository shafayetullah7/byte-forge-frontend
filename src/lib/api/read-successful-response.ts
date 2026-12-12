import { ApiError } from "./types";
import { parseApiErrorResponse } from "./parse-api-error-response";

/** JSON is untrusted at the transport boundary. Endpoint DTOs describe its
 * expected shape; endpoint-specific validation belongs with the contract.
 */
export async function readSuccessfulJson(response: Response, unwrapData = true): Promise<unknown> {
  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new ApiError("Expected a valid JSON response", response.status);
  }

  if (body !== null && typeof body === "object" && "success" in body &&
      typeof body.success === "boolean") {
    if (body.success === false) {
      const error = parseApiErrorResponse(body, response.status);
      throw new ApiError(error.message, response.status, error);
    }
    if (unwrapData && "data" in body) return body.data;
  }

  return body;
}

/** Non-JSON modes have distinct return types; void explicitly discards the
 * successful response body, including 204 and ordinary JSON acknowledgements.
 */
export async function readSuccessfulBody(
  response: Response,
  responseType: "blob" | "text" | "void",
): Promise<Blob | string | void> {
  try {
    if (responseType === "blob") return await response.blob();
    if (responseType === "text") return await response.text();
    // Consume the body when present, rather than leaking a streaming response.
    if (response.body) await response.arrayBuffer();
  } catch {
    throw new ApiError("Unable to read API response", response.status);
  }
}
