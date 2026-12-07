import { z } from "zod";

/** Wire contract returned by the backend's OIDC session check. */
export const authUserSchema = z.object({
  id: z.string().min(1),
  firstName: z.string(),
  lastName: z.string(),
  userName: z.string(),
  email: z.string().nullable(),
  emailVerified: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export type AuthUser = z.infer<typeof authUserSchema>;

/** GET /user/profile returns the user row, not just the session projection. */
export const userProfileSchema = authUserSchema.extend({
  avatar: z.string().nullable(),
  emailVerifiedAt: z.string().nullable(),
  isActive: z.boolean(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;
