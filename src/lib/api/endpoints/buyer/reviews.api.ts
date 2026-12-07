import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { createReviewSchema, reviewIdSchema, validateReviewRequest } from "~/lib/reviews/review-contract";
import type {
  BuyerReviewEligibility,
  CreateReviewRequest,
} from "../../types/review.types";

const BASE_PATH = "/api/v1/user/buyer/reviews";

export const getReviewEligibility = query(
  async (orderItemId: string) => {
    "use server";
    return fetcher<BuyerReviewEligibility>(
      `${BASE_PATH}/eligibility/${validateReviewRequest(reviewIdSchema, orderItemId)}`
    );
  },
  "buyer-review-eligibility"
);

export const createReview = async (input: CreateReviewRequest) => {
  return fetcher(`${BASE_PATH}`, {
    method: "POST",
    body: JSON.stringify(validateReviewRequest(createReviewSchema, input)),
  });
};

export const invalidateReviewEligibility = (orderItemId: string) => revalidate(getReviewEligibility.keyFor(orderItemId));
