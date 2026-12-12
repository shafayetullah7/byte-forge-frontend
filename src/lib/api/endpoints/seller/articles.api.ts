import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { ApiError } from "../../types";
import { contentIdSchema, contentListSchema, createArticleSchema, updateArticleSchema, validateContentRequest } from "~/lib/seller/content-contract";
import type {
  CreateArticlePayload,
  SellerArticleDetail,
  SellerArticleListResponse,
  UpdateArticlePayload,
} from "../../types/seller/articles.types";

const BASE_PATH = "/api/v1/user/seller/articles";

type SuccessEnvelope<T> = { success: boolean; message: string; data: T };

export const getSellerArticles = query(
  async (params?: { page?: number; limit?: number; moderationStatus?: string }) => {
    "use server";
    return fetcher<SellerArticleListResponse>(BASE_PATH, {
      params: validateContentRequest(contentListSchema, params ?? {}),
      unwrapData: false,
    });
  },
  "seller-articles",
);

export const getSellerArticle = query(
  async (id: string) => {
    "use server";
    try {
      return await fetcher<SuccessEnvelope<SellerArticleDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}`, {
        unwrapData: false,
      });
    } catch (error) {
      if (error instanceof ApiError && error.statusCode === 404) return null;
      throw error;
    }
  },
  "seller-article-detail",
);

export async function createSellerArticle(payload: CreateArticlePayload) {
  const response = await fetcher<SuccessEnvelope<SellerArticleDetail>>(BASE_PATH, {
    method: "POST",
    body: JSON.stringify(validateContentRequest(createArticleSchema, payload)),
    unwrapData: false,
  });
  return response.data;
}

export async function updateSellerArticle(id: string, payload: UpdateArticlePayload) {
  const response = await fetcher<SuccessEnvelope<SellerArticleDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}`, {
    method: "PATCH",
    body: JSON.stringify(validateContentRequest(updateArticleSchema, payload)),
    unwrapData: false,
  });
  return response.data;
}

export async function submitSellerArticle(id: string) {
  const response = await fetcher<SuccessEnvelope<SellerArticleDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}/submit`, {
    method: "POST",
    unwrapData: false,
  });
  return response.data;
}

export async function archiveSellerArticle(id: string) {
  const response = await fetcher<SuccessEnvelope<SellerArticleDetail>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}/archive`, {
    method: "POST",
    unwrapData: false,
  });
  return response.data;
}

export async function deleteSellerArticle(id: string) {
  await fetcher<SuccessEnvelope<{ deleted: boolean }>>(`${BASE_PATH}/${validateContentRequest(contentIdSchema, id)}`, {
    method: "DELETE",
    unwrapData: false,
  });
}

export const invalidateSellerArticles = () => revalidate(getSellerArticles.key);

export const invalidateSellerArticle = (id: string) => {
  revalidate(getSellerArticles.key);
  revalidate(getSellerArticle.keyFor(id));
};
