import { describe, expect, it } from "vitest";
import { followShopSlugSchema, shopFollowIntentSchema, wishlistVariantIdSchema } from "./favorites-contract";

describe("wishlist and shop-follow contracts", () => {
  it("requires a variant UUID", () => {
    expect(wishlistVariantIdSchema.safeParse("123e4567-e89b-42d3-a456-426614174000").success).toBe(true);
    expect(wishlistVariantIdSchema.safeParse("plant-slug").success).toBe(false);
  });
  it("matches backend shop slug normalization and restrictions", () => {
    expect(followShopSlugSchema.parse("  green-shop-2  ")).toBe("green-shop-2");
    for (const value of ["", "Green", "a--b", "a/b", "../a", "a?x=1", "-a"]) {
      expect(followShopSlugSchema.safeParse(value).success).toBe(false);
    }
  });
  it("requires an explicit boolean mutation intent", () => {
    expect(shopFollowIntentSchema.parse({ slug: "green-shop", follow: false })).toEqual({ slug: "green-shop", follow: false });
    expect(shopFollowIntentSchema.safeParse({ slug: "green-shop", follow: "false" }).success).toBe(false);
    expect(shopFollowIntentSchema.safeParse({ slug: "green-shop" }).success).toBe(false);
  });
});
