import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { ApiError } from "../../types";
import { contentIdSchema, contentListSchema, createCampaignSchema, updateCampaignSchema, validateContentRequest } from "~/lib/seller/content-contract";
import type {
  CreateCampaignPayload,
  SellerCampaignDetail,
  SellerCampaignListResponse,
  UpdateCampaignPayload,
} from "../../types/seller/campaigns.types";

const BASE_PATH = "/api/v1/user/seller/campaigns";

type SuccessEnvelope<T> = { success: boolean; message: string; data: T };

export const getSellerCampaigns = query(
  async (params?: { page?: number; limit?: number; moderationStatus?: string }) => {
    "use server";
    return fetcher<SellerCampaignListResponse>(BASE_PATH, {
      params: validateContentRequest(contentListSchema, params ?? {}),
      unwrapData: false,
    });
  },
  "seller-campaigns",
);

export const getSellerCampaign = query(
  async (id: string) => {
    "use server";
    try {
      return await fetcher<SuccessEnvelope<SellerCampaignDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}`, {
        unwrapData: false,
      });
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) return null;
      throw error;
    }
  },
  "seller-campaign-detail",
);

export async function createSellerCampaign(payload: CreateCampaignPayload) {
  const response = await fetcher<SuccessEnvelope<SellerCampaignDetail>>(BASE_PATH, {
    method: "POST",
    body: JSON.stringify(validateContentRequest(createCampaignSchema, payload)),
    unwrapData: false,
  });
  return response.data;
}

export async function updateSellerCampaign(id: string, payload: UpdateCampaignPayload) {
  const response = await fetcher<SuccessEnvelope<SellerCampaignDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}`, {
    method: "PATCH",
    body: JSON.stringify(validateContentRequest(updateCampaignSchema, payload)),
    unwrapData: false,
  });
  return response.data;
}

export async function submitSellerCampaign(id: string) {
  const response = await fetcher<SuccessEnvelope<SellerCampaignDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}/submit`, {
    method: "POST",
    unwrapData: false,
  });
  return response.data;
}

export async function archiveSellerCampaign(id: string) {
  const response = await fetcher<SuccessEnvelope<SellerCampaignDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}/archive`, {
    method: "POST",
    unwrapData: false,
  });
  return response.data;
}

export async function deleteSellerCampaign(id: string) {
  await fetcher<SuccessEnvelope<{ deleted: boolean }>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}`, {
    method: "DELETE",
    unwrapData: false,
  });
}

export const invalidateSellerCampaigns = () => revalidate(getSellerCampaigns.key);

export const invalidateSellerCampaign = (id: string) => {
  revalidate(getSellerCampaigns.key);
  revalidate(getSellerCampaign.keyFor(id));
};
