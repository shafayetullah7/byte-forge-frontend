import type { Address, ListAddressesParams } from "../../types/address.types";
import type { PaginationMeta } from "../../types/pagination.types";

export interface AddressPage {
  data: Address[];
  meta: PaginationMeta;
}

const PAGE_SIZE = 100;
const MAX_PAGES = 100;

/** Preserve explicitly paginated calls; otherwise follow the backend's pages metadata. */
export async function loadAddressList(
  request: (params: ListAddressesParams) => Promise<AddressPage>,
  params: ListAddressesParams = {},
): Promise<Address[]> {
  if (params.page !== undefined || params.limit !== undefined) {
    return (await request(params)).data;
  }

  const addresses: Address[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await request({ ...params, page, limit: PAGE_SIZE });
    const { data, meta } = response;
    if (!Array.isArray(data) || !meta || meta.page !== page || meta.limit !== PAGE_SIZE ||
        !Number.isSafeInteger(meta.pages) || meta.pages < 0) {
      throw new Error("Invalid address pagination response");
    }
    if (meta.pages > MAX_PAGES) {
      throw new Error("Address list exceeds the supported pagination limit");
    }
    if (page < meta.pages && data.length === 0) {
      throw new Error("Address pagination returned an empty intermediate page");
    }
    addresses.push(...data);
    if (page >= meta.pages) return addresses;
  }
  throw new Error("Address pagination did not finish");
}
