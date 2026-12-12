import { formAction } from "@solidjs/router";
import {
  replaceValuePoints,
  replaceWhyChooseUs,
  updateStorefrontProfile,
} from "~/lib/api/endpoints/seller/storefront.api";
import { refreshShopMutationCaches } from "~/lib/shop/shop-cache";
import type {
  ReplaceStorefrontListPayload,
  UpdateStorefrontProfilePayload,
} from "~/lib/shop/storefront.types";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type StorefrontMutationResult =
  | { success: true }
  | { success: false; error: { message: string; statusCode?: number } };

async function runStorefrontMutation(
  mutation: () => Promise<unknown>,
): Promise<StorefrontMutationResult> {
  try {
    await mutation();
    await refreshShopMutationCaches();
    return { success: true };
  } catch (error) {
    const { statusCode, message } = normalizeApiError(error, "Storefront operation failed");
    return { success: false, error: { statusCode, message } };
  }
}

export const updateStorefrontProfileAction = formAction(
  async (payload: UpdateStorefrontProfilePayload): Promise<StorefrontMutationResult> => {
    "use server";
    return runStorefrontMutation(() => updateStorefrontProfile(payload));
  },
  "update-storefront-profile",
);

export const replaceWhyChooseUsAction = formAction(
  async (payload: ReplaceStorefrontListPayload): Promise<StorefrontMutationResult> => {
    "use server";
    return runStorefrontMutation(() => replaceWhyChooseUs(payload));
  },
  "replace-why-choose-us",
);

export const replaceValuePointsAction = formAction(
  async (payload: ReplaceStorefrontListPayload): Promise<StorefrontMutationResult> => {
    "use server";
    return runStorefrontMutation(() => replaceValuePoints(payload));
  },
  "replace-value-points",
);
