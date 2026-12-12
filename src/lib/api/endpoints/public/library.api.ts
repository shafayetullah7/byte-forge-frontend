import { fetcher } from '../../api-client';
import { z } from 'zod';
import { validateCatalogRequest } from '~/lib/plants/public-catalog-contract';
import { categoryTreeSchema, flatCategorySchema, tagSchema, tagGroupSchema, parsePublicResponse } from '../../public-reference-contract';
import type { TreeCategory, TreeCategoryNode, CategoryFilter, PublicTagGroup, PublicTag, TagFilter } from '../../types/library.types';

/**
 * Library API endpoints
 * 
 * Refactored to use the functional fetcher with unwrapped responses.
 */
export const libraryApi = {
  /**
   * Tree Categories (public)
   */
  treeCategories: {
    /**
     * Get all active categories
     */
    getAll: async (filter?: CategoryFilter): Promise<TreeCategory[]> => {
      return parsePublicResponse(z.array(flatCategorySchema), await fetcher<unknown>("/api/v1/tree-categories", {
        params: filter ? { ...filter } : undefined,
      }), "categories");
    },

    /**
     * Get category tree (hierarchical)
     */
    getTree: async (filter?: CategoryFilter): Promise<TreeCategoryNode[]> => {
      return parsePublicResponse(z.array(categoryTreeSchema), await fetcher<unknown>("/api/v1/tree-categories/tree", {
        params: filter ? { ...filter } : undefined,
      }), "category tree");
    },

    /**
     * Get a single category by ID
     */
    getById: async (id: string, filter?: CategoryFilter): Promise<TreeCategory> => {
      return parsePublicResponse(flatCategorySchema, await fetcher<unknown>(`/api/v1/tree-categories/${validateCatalogRequest(z.string().uuid(), id)}`, {
        params: filter ? { ...filter } : undefined,
      }), "category");
    },
  },

  /**
   * Tags (public)
   */
  tags: {
    /**
     * Get all active tags grouped by group
     */
    getAll: async (filter?: TagFilter): Promise<PublicTagGroup[]> => {
      return parsePublicResponse(z.array(tagGroupSchema), await fetcher<unknown>("/api/v1/tags", {
        params: filter ? { ...filter } : undefined,
      }), "tag groups");
    },

    /**
     * Get a single tag by ID
     */
    getById: async (id: string, filter?: TagFilter): Promise<PublicTag> => {
      return parsePublicResponse(tagSchema, await fetcher<unknown>(`/api/v1/tags/${validateCatalogRequest(z.string().uuid(), id)}`, {
        params: filter ? { ...filter } : undefined,
      }), "tag");
    },
  },
};
