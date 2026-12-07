/** Pagination metadata emitted by the backend ResponseService. */
export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  pages: number;
}
