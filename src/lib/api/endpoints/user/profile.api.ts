import { fetcher } from "../../api-client";
import { userProfileSchema, type UserProfile } from "../../types/auth.types";
import { ApiError } from "../../types";

/**
 * User/Profile API endpoints
 * 
 * Refactored to use the functional fetcher with unwrapped responses.
 */
export const userApi = {
  /**
   * Get current user's profile
   */
  getProfile: async (): Promise<UserProfile> => {
    const data = await fetcher<unknown>("/api/v1/user/profile");
    const parsed = userProfileSchema.safeParse(data);
    if (!parsed.success) throw new ApiError("Invalid user profile response", 502);
    return parsed.data;
  },
};
