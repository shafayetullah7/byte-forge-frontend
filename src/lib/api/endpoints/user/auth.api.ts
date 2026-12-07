import { fetcher } from "../../api-client";
import { authUserSchema, type AuthUser } from "../../types/auth.types";
import { ApiError } from "../../types";

/**
 * Authentication API endpoints (OIDC-only — login/callback on byte-forge-auth API).
 */
export const authApi = {
  oidcCheck: async (headers?: HeadersInit): Promise<AuthUser> => {
    const data = await fetcher<unknown>("/api/v1/user/auth/oidc-check", {
      headers,
      strict: false,
    });
    const parsed = authUserSchema.safeParse(data);
    if (!parsed.success) throw new ApiError("Invalid session response", 502);
    return parsed.data;
  },

  refreshOidcTokens: async (): Promise<null> => {
    return fetcher<null>("/api/v1/user/auth/oidc/refresh", {
      method: "POST",
      strict: false,
    });
  },

  logout: async (): Promise<void> => {
    return fetcher("/api/v1/user/auth/logout", {
      method: "POST",
      strict: false,
      responseType: "void",
    });
  },
};
