import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { reportReviewSchema, reviewIdSchema, sellerReviewFilterSchema, validateReviewRequest } from "~/lib/reviews/review-contract";
import type {
  ReviewStatus,
  SellerProductReviewResponse,
} from "../../types/review.types";

export interface SellerReviewFilter {
  page?: number;
  limit?: number;
  status?: ReviewStatus;
  rating?: number;
}

export const getSellerProductReviews = query(
  async (productId: string, filter?: SellerReviewFilter) => {
    "use server";
    const params = validateReviewRequest(sellerReviewFilterSchema, filter ?? {});

    return fetcher<SellerProductReviewResponse>(
      `/api/v1/user/seller/products/${validateReviewRequest(reviewIdSchema, productId)}/reviews`,
      { params }
    );
  },
  "seller-product-reviews"
);

export interface ReportSellerReviewRequest {
  reason: string;
  details?: string;
}

export const reportSellerReview = async (
  productId: string,
  reviewId: string,
  body: ReportSellerReviewRequest
) => {
  validateReviewRequest(reviewIdSchema, productId);
  return fetcher(`/api/v1/user/seller/reviews/${validateReviewRequest(reviewIdSchema, reviewId)}/report`, {
    method: "POST",
    body: JSON.stringify(validateReviewRequest(reportReviewSchema, body)),
  });
};

export const invalidateSellerProductReviews = () => revalidate(getSellerProductReviews.key);
