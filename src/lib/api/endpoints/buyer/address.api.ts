import { query, revalidate } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { loadAddressList, type AddressPage } from "./address-list";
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
 * Get the complete address list unless explicit pagination is requested.
 * Supports filtering by type (shipping/billing/both).
 */
export const getAddresses = query(
  async (params?: ListAddressesParams): Promise<Address[]> => {
    "use server";
    return loadAddressList((pageParams) =>
      fetcher<AddressPage>(BASE_PATH, { params: { ...pageParams }, unwrapData: false }),
      params,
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
export const invalidateAddresses = () => revalidate(getAddresses.keyFor());

/**
 * Invalidate a specific address cache
 */
export const invalidateAddressById = (id: string) =>
  revalidate(getAddressById.keyFor(id));

/**
 * Invalidate all address-related caches
 */
export const invalidateAllAddresses = () => {
  revalidate(getAddresses.keyFor());
};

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
  await fetcher(`${BASE_PATH}/${id}`, {
    method: "DELETE",
    responseType: "void",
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
  invalidateAddresses();
  invalidateAddressById(id);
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
