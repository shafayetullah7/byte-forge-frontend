import { fetcher } from "../../api-client";
import { parseSearchSuggestions, searchSuggestRequestSchema, validateCatalogRequest } from "~/lib/plants/public-catalog-contract";
import type { SearchSuggestData } from "../../types/public/search.types";

export type GetSearchSuggestOptions = {
  signal?: AbortSignal;
  limit?: number;
};

/**
 * Navbar typeahead — client-only (no SSR query cache).
 */
export async function getSearchSuggest(
  q: string,
  options?: GetSearchSuggestOptions,
): Promise<SearchSuggestData> {
  const params = validateCatalogRequest(searchSuggestRequestSchema, { q, limit: options?.limit });
  const response = await fetcher<unknown>("/api/v1/search/suggest", {
    params,
    signal: options?.signal,
    strict: false,
  });
  return parseSearchSuggestions(response);
}
