import { formAction } from "@solidjs/router";
import {
  archiveSellerArticle,
  createSellerArticle,
  deleteSellerArticle,
  submitSellerArticle,
  updateSellerArticle,
} from "./articles.api";
import type { CreateArticlePayload, UpdateArticlePayload } from "../../types/seller/articles.types";
import { normalizeApiError } from "~/lib/api/normalize-api-error";

export type ArticleMutationResult =
  | { success: true; id?: string }
  | { success: false; error: { message: string; statusCode?: number } };

function mutationError(error: unknown): ArticleMutationResult {
  const { statusCode, message } = normalizeApiError(error, "Article operation failed");
  return { success: false, error: { statusCode, message } };
}

export const createArticleAction = formAction(
  async (payload: CreateArticlePayload): Promise<ArticleMutationResult> => {
    "use server";
    try {
      const data = await createSellerArticle(payload);
      return { success: true, id: data.id };
    } catch (error) {
      return mutationError(error);
    }
  },
  "create-article",
);

export const updateArticleAction = formAction(
  async (input: { id: string; payload: UpdateArticlePayload }): Promise<ArticleMutationResult> => {
    "use server";
    try {
      await updateSellerArticle(input.id, input.payload);
      return { success: true, id: input.id };
    } catch (error) {
      return mutationError(error);
    }
  },
  "update-article",
);

export const submitArticleAction = formAction(
  async (id: string): Promise<ArticleMutationResult> => {
    "use server";
    try {
      await submitSellerArticle(id);
      return { success: true, id };
    } catch (error) {
      return mutationError(error);
    }
  },
  "submit-article",
);

export const archiveArticleAction = formAction(
  async (id: string): Promise<ArticleMutationResult> => {
    "use server";
    try {
      await archiveSellerArticle(id);
      return { success: true, id };
    } catch (error) {
      return mutationError(error);
    }
  },
  "archive-article",
);

export const deleteArticleAction = formAction(
  async (id: string): Promise<ArticleMutationResult> => {
    "use server";
    try {
      await deleteSellerArticle(id);
      return { success: true };
    } catch (error) {
      return mutationError(error);
    }
  },
  "delete-article",
);
