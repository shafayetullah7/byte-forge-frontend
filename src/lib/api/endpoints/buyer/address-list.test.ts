import { describe, expect, it, vi } from "vitest";
import { loadAddressList, type AddressPage } from "./address-list";
import type { Address, ListAddressesParams } from "../../types/address.types";

function address(id: number): Address {
  return {
    id: String(id), type: "shipping", label: "Home", recipientName: "Test",
    phone: "+8801712345678", addressLine1: "Road 1", addressLine2: null,
    districtId: "district", divisionId: "division", city: "Dhaka", state: null,
    postalCode: null, country: "Bangladesh", companyName: null,
    deliveryInstructions: null, billingNotes: null, isDefault: id === 101,
    createdAt: "", updatedAt: "",
  };
}

function result(page: number, total: number, data: Address[]): AddressPage {
  return { data, meta: { page, limit: 100, total, pages: Math.ceil(total / 100) } };
}

describe("buyer address list pagination", () => {
  it("requests all pages, preserving filters and addresses beyond the default page", async () => {
    const first = Array.from({ length: 100 }, (_, index) => address(index + 1));
    const second = [address(101)];
    const request = vi.fn(async (params: ListAddressesParams) =>
      params.page === 1 ? result(1, 101, first) : result(2, 101, second));
    const list = await loadAddressList(request, { type: "shipping" });
    expect(list).toEqual([...first, ...second]);
    expect(list.find((item) => item.isDefault)?.id).toBe("101");
    expect(request.mock.calls).toEqual([
      [{ type: "shipping", page: 1, limit: 100 }],
      [{ type: "shipping", page: 2, limit: 100 }],
    ]);
  });

  it("handles the backend's empty result with zero pages", async () => {
    const request = vi.fn(async () => result(1, 0, []));
    expect(await loadAddressList(request)).toEqual([]);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("preserves explicit pagination without fetching other pages", async () => {
    const params = { type: "billing", page: 2, limit: 10 } as const;
    const request = vi.fn(async (_params: ListAddressesParams) => result(2, 101, [address(11)]));
    expect(await loadAddressList(request, params)).toEqual([address(11)]);
    expect(request.mock.calls).toEqual([[params]]);
  });

  it("rejects invalid pagination rather than presenting a partial list", async () => {
    await expect(loadAddressList(async () => result(2, 101, []))).rejects.toThrow("Invalid address pagination");
    await expect(loadAddressList(async () => result(1, 101, []))).rejects.toThrow("empty intermediate page");
    await expect(loadAddressList(async () => result(1, 10001, []))).rejects.toThrow("supported pagination limit");
  });
});
