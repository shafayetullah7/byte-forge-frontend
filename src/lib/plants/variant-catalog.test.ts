import { describe, expect, it } from "vitest";
import { createEmptyVariant } from "~/lib/types/plant-form";
import { collectVariantWarnings, getVariantCompletionPercent, updateVariantById, selectBaseVariantById } from "./variant-catalog";

const t = (key: string) => key;
const prefix = "seller.products.newPlant.";
const variant = (id: string, isBase: boolean, price: number | "" = 150) => ({ ...createEmptyVariant(), id, isBase, price });

describe("variant catalog model", () => {
  it("preserves the existing warning order and pricing rules", () => {
    expect(collectVariantWarnings([], t)).toEqual([prefix + "atLeastOneVariant"]);
    expect(collectVariantWarnings([variant("a", false, ""), variant("b", false, 0)], t)).toEqual([
      prefix + "variantTitle #1: " + prefix + "priceRequired",
      prefix + "variantTitle #2: " + prefix + "priceRequired",
      prefix + "exactlyOneBase",
    ]);
    expect(collectVariantWarnings([variant("a", true)], t)).toEqual([]);
  });
  it("calculates completion from the same eleven attributes", () => {
    const item = variant("a", true);
    expect(getVariantCompletionPercent(item)).toBe(64);
    expect(getVariantCompletionPercent({ ...item, currentHeight: "10cm" })).toBe(73);
  });
  it("updates the selected identity after reordering and leaves other variants intact", () => {
    const a = variant("a", true), b = variant("b", false);
    const updated = updateVariantById([b, a], "b", item => ({ ...item, price: 300 }));
    expect(updated[0].price).toBe(300);
    expect(updated[1]).toBe(a);
    expect(b.price).toBe(150);
  });
  it("selects exactly one base and ignores a missing identity", () => {
    const items = [variant("a", true), variant("b", false)];
    expect(selectBaseVariantById(items, "b").map(item => item.isBase)).toEqual([false, true]);
    expect(selectBaseVariantById(items, "missing")).toBe(items);
    expect(items.map(item => item.isBase)).toEqual([true, false]);
  });
});
