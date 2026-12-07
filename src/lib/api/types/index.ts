/**
 * Common API response wrapper
 */
export interface ApiResponse<T = unknown> {
  success: boolean;
  message: string;
  data?: T;
}

/**
 * Nested error payload from auth API (`ResponseService.error`).
 */
export interface ApiErrorPayload {
  code?: string;
  details?: string;
  validationErrors?: Array<{
    field: string;
    message: string;
    code?: string;
  }>;
}

/**
 * API error response structure
 */
export interface ApiErrorResponse {
  success: false;
  message: string;
  error?: string | ApiErrorPayload;
  statusCode?: number;
  errors?: Array<{
    field: string;
    message: string;
  }>;
  validationErrors?: Array<{
    field: string;
    message: string;
    code?: string;
  }>;
  details?: string;
}

export type { PaginationMeta } from "./pagination.types";

/**
 * Pagination query parameters
 */
export interface PaginationParams {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}

/**
 * Paginated response structure
 */
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

/**
 * Custom API Error class
 *
 * Thrown by the API client for all non-2xx responses.
 * Contains the HTTP status code and the parsed error response from the server.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public statusCode: number,
    public response?: ApiErrorResponse
  ) {
    super(message);
    this.name = "ApiError";
  }
}

// Public plants types
export * from "./public/plants.types";

// Plant AI draft types
export * from "./plant-ai.types";

// Address types
export * from "./address.types";

// Order types
export * from "./order.types";
