import { query } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { z } from "zod";
import { tagGroupSchema, parsePublicResponse } from "~/lib/api/public-reference-contract";

export interface TagGroup {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  tags: Tag[];
}

export interface Tag {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  usageCount: number;
}

/**
 * Get all active tags grouped by group (public endpoint, localized)
 */
export const getTags = query(
  async () => {
    "use server";
    return parsePublicResponse(z.array(tagGroupSchema), await fetcher<unknown>("/api/v1/tags"), "tag groups");
  },
  "public-tags"
);
