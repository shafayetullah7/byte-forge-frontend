/** Load the complete address book using the backend's bounded page size. */
export async function collectAddressPages<T>(
  load: (page: number, limit: number) => Promise<unknown>,
): Promise<T[]> {
  const items: T[] = [];
  for (let page = 1; ; page++) {
    const response = await load(page, 100);
    if (!response || typeof response !== "object" || !("data" in response) ||
        !Array.isArray(response.data) || !("meta" in response) ||
        !response.meta || typeof response.meta !== "object" ||
        !("page" in response.meta) || response.meta.page !== page ||
        !("pages" in response.meta) || typeof response.meta.pages !== "number" ||
        !Number.isSafeInteger(response.meta.pages) || response.meta.pages < 0) {
      throw new Error("Invalid address pagination response");
    }
    items.push(...response.data as T[]);
    if (page >= response.meta.pages) return items;
    if (!response.data.length || page >= 1000) throw new Error("Incomplete address pagination response");
  }
}
