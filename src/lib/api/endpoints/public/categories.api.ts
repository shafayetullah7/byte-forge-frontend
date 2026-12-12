import { query } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { z } from "zod";
import { categoryTreeSchema, parsePublicResponse } from "~/lib/api/public-reference-contract";

export interface CategoryTranslation {
  locale: string;
  name: string;
  description: string | null;
}

export interface CategoryTree {
  id: string;
  slug: string;
  name: string;
  childrenCount: number;
  parentId: string | null;
  children: CategoryTree[] | null;
}

/**
 * Get category tree (public endpoint, localized)
 */
export const getCategoryTree = query(
  async () => {
    "use server";
    return parsePublicResponse(z.array(categoryTreeSchema), await fetcher<unknown>("/api/v1/tree-categories/tree"), "category tree");
  },
  "public-category-tree"
);
