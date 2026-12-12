import { formAction } from "@solidjs/router";
import {
  sellerShopApi,
  type UpdateAddressDto,
  type UpdateContactDto,
  type UpdateShopInfoDto,
} from "~/lib/api/endpoints/seller/shop-detail.api";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type ShopMutationResult =
  | { success: true }
  | {
      success: false;
      error: {
        message: string;
        statusCode?: number;
        validationErrors?: Array<{ field: string; message: string }>;
      };
    };

function shopMutationError(error: unknown): ShopMutationResult {
  const { statusCode, message, validationErrors } = normalizeApiError(error, "Shop operation failed");
  return { success: false, error: { statusCode, message, validationErrors } };
}

async function runShopMutation(
  mutation: () => Promise<unknown>,
): Promise<ShopMutationResult> {
  try {
    await mutation();
    return { success: true };
  } catch (error) {
    return shopMutationError(error);
  }
}

export const updateAddressAction = formAction(
  async (data: UpdateAddressDto): Promise<ShopMutationResult> => {
    "use server";
    return runShopMutation(() => sellerShopApi.updateAddress(data));
  },
  "update-address-action",
);

export const updateContactAction = formAction(
  async (data: UpdateContactDto): Promise<ShopMutationResult> => {
    "use server";
    return runShopMutation(() => sellerShopApi.updateContact(data));
  },
  "update-contact-action",
);

export const updateBrandingAction = formAction(
  async (data: { logoId?: string; bannerId?: string }): Promise<ShopMutationResult> => {
    "use server";
    return runShopMutation(() => sellerShopApi.updateBranding(data));
  },
  "update-branding-action",
);

export const updateShopInfoAction = formAction(
  async (dto: UpdateShopInfoDto): Promise<ShopMutationResult> => {
    "use server";
    return runShopMutation(() => sellerShopApi.updateShopInfo(dto));
  },
  "update-shop-info",
);

export const submitShopForReviewAction = formAction(
  async (dto: UpdateShopInfoDto): Promise<ShopMutationResult> => {
    "use server";
    return runShopMutation(() => sellerShopApi.submitForReview(dto));
  },
  "submit-shop-for-review",
);

export const deleteShopAction = formAction(async (): Promise<ShopMutationResult> => {
  "use server";
  try {
    await sellerShopApi.delete();
    return { success: true };
  } catch (error) {
    return shopMutationError(error);
  }
}, "delete-shop");
