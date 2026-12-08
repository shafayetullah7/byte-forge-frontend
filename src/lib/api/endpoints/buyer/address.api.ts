import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { collectAddressPages } from "../../address-pagination";
import type {
  Address,
  CreateAddressRequest,
  UpdateAddressRequest,
  ListAddressesParams,
} from "../../types/address.types";

const BASE_PATH = "/api/v1/user/buyer/addresses";

// ========================
// Query Functions (read)
// ========================

/**
 * Get all addresses for the authenticated user
 * Supports filtering by type (shipping/billing/both)
 */
export const getAddresses = query(
  async (params?: ListAddressesParams): Promise<Address[]> => {
    "use server";
    const queryParams: Record<string, string | number | boolean | undefined> = {};
    if (params) {
      if (params.page !== undefined) queryParams.page = params.page;
      if (params.limit !== undefined) queryParams.limit = params.limit;
      if (params.type !== undefined) queryParams.type = params.type;
      if (params.sortBy !== undefined) queryParams.sortBy = params.sortBy;
      if (params.sortOrder !== undefined) queryParams.sortOrder = params.sortOrder;
    }
    if (params?.page !== undefined || params?.limit !== undefined) {
      return fetcher<Address[]>(BASE_PATH, { params: queryParams });
    }
    return collectAddressPages<Address>((page, limit) =>
      fetcher<unknown>(BASE_PATH, {
        params: { ...queryParams, page, limit },
        unwrapData: false,
      }),
    );
  },
  "buyer-addresses"
);

/**
 * Get a single address by ID
 */
export const getAddressById = query(
  async (id: string): Promise<Address> => {
    "use server";
    return fetcher<Address>(`${BASE_PATH}/${id}`);
  },
  "buyer-address-by-id"
);

// ========================
// Cache Invalidation
// ========================

/**
 * Invalidate addresses list cache
 */
export const invalidateAddresses = () => revalidate(getAddresses.key);

/**
 * Invalidate a specific address cache
 */
export const invalidateAddressById = (id: string) =>
  revalidate(getAddressById.keyFor(id));

/**
 * Invalidate all address-related caches
 */
export const invalidateAllAddresses = () => revalidate([getAddresses.key, getAddressById.key]);

// ========================
// Mutation Functions (write)
// ========================

/**
 * Create a new address
 */
export const createAddress = async (
  data: CreateAddressRequest
): Promise<Address> => {
  const result = await fetcher<Address>(BASE_PATH, {
    method: "POST",
    body: JSON.stringify(data),
  });
  invalidateAddresses();
  return result;
};

/**
 * Update an existing address
 */
export const updateAddress = async (
  id: string,
  data: UpdateAddressRequest
): Promise<Address> => {
  const result = await fetcher<Address>(`${BASE_PATH}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(data),
  });
  invalidateAddresses();
  invalidateAddressById(id);
  return result;
};

/**
 * Delete an address
 */
export const deleteAddress = async (id: string): Promise<void> => {
  await fetcher<void>(`${BASE_PATH}/${id}`, {
    method: "DELETE",
  });
  invalidateAddresses();
  invalidateAddressById(id);
};

/**
 * Set an address as the default
 */
export const setDefaultAddress = async (id: string): Promise<Address> => {
  const result = await fetcher<Address>(`${BASE_PATH}/${id}/default`, {
    method: "PATCH",
  });
  invalidateAllAddresses();
  return result;
};

// ========================
// Namespace Export
// ========================

/**
 * Address API endpoints
 */
export const addressApi = {
  list: getAddresses,
  getById: getAddressById,
  create: createAddress,
  update: updateAddress,
  delete: deleteAddress,
  setDefault: setDefaultAddress,
  invalidate: invalidateAllAddresses,
};
