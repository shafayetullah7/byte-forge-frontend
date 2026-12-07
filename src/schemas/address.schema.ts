import { z } from "zod";

const addressTranslationSchema = z.object({
  country: z.string().min(2, "seller.shop.myShop.shopAddress.countryRequired"),
  division: z.string().min(2, "seller.shop.myShop.shopAddress.divisionRequired"),
  district: z.string().min(2, "seller.shop.myShop.shopAddress.districtRequired"),
  street: z.string().min(5, "seller.shop.myShop.shopAddress.streetRequired"),
});

/**
 * Zod schema for address form validation
 */
export const addressSchema = z.object({
  postalCode: z.string().optional(),
  latitude: z.string().optional(),
  longitude: z.string().optional(),
  googleMapsLink: z.string().optional(),
  translations: z.object({
    en: addressTranslationSchema,
    bn: addressTranslationSchema,
  }),
});

/**
 * Type inferred from the zod schema
 */
export type AddressFormData = z.infer<typeof addressSchema>;
