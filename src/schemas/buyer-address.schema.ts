import { z } from "zod";

/**
 * Zod schema for buyer address form validation.
 * Matches the native Zod address DTOs in backend dev.
 *
 * For nullable optional fields: accepts string | null | undefined.
 * Empty strings are normalized to null in buildDto, not in the schema.
 */
const addressFieldsSchema = z.object({
  type: z.enum(["shipping", "billing"]).optional(),
  label: z
    .string()
    .trim()
    .min(1, "buyer.addresses.validation.labelRequired")
    .max(50, "buyer.addresses.validation.labelTooLong"),
  recipientName: z
    .string()
    .trim()
    .min(1, "buyer.addresses.validation.recipientNameRequired")
    .max(100, "buyer.addresses.validation.recipientNameTooLong"),
  phone: z
    .string()
    .trim()
    .min(1, "buyer.addresses.validation.phoneRequired")
    .max(20, "buyer.addresses.validation.phoneTooLong")
    .regex(/^\+?[1-9]\d{1,14}$/, "buyer.addresses.validation.phoneInvalid"),
  addressLine1: z
    .string()
    .trim()
    .min(1, "buyer.addresses.validation.addressLine1Required")
    .max(255, "buyer.addresses.validation.addressLine1TooLong"),
  addressLine2: z
    .string()
    .trim()
    .max(255, "buyer.addresses.validation.addressLine2TooLong")
    .nullable()
    .optional(),
  districtId: z
    .string()
    .uuid("buyer.addresses.validation.districtRequired"),
  divisionId: z
    .string()
    .uuid("buyer.addresses.validation.divisionRequired"),
  postalCode: z
    .string()
    .trim()
    .max(20, "buyer.addresses.validation.postalCodeTooLong")
    .refine(
      (val) => val == null || /^\d{4,10}$/.test(val),
      "buyer.addresses.validation.postalCodeInvalid"
    )
    .nullable()
    .optional(),
  country: z
    .string()
    .trim()
    .min(1, "buyer.addresses.validation.countryRequired")
    .max(100, "buyer.addresses.validation.countryTooLong")
    .optional(),
  companyName: z
    .string()
    .trim()
    .max(255, "buyer.addresses.validation.companyNameTooLong")
    .nullable()
    .optional(),
  deliveryInstructions: z
    .string()
    .trim()
    .max(1000, "buyer.addresses.validation.deliveryInstructionsTooLong")
    .nullable()
    .optional(),
  billingNotes: z
    .string()
    .trim()
    .max(1000, "buyer.addresses.validation.billingNotesTooLong")
    .nullable()
    .optional(),
  isDefault: z.boolean().optional(),
});

/**
 * Type inferred from the zod schema
 */
export const buyerAddressSchema = addressFieldsSchema.extend({
  type: addressFieldsSchema.shape.type.default("shipping"),
  country: addressFieldsSchema.shape.country.default("Bangladesh"),
  isDefault: addressFieldsSchema.shape.isDefault.default(false),
});
export const createAddressRequestSchema = addressFieldsSchema;
export const updateAddressRequestSchema = addressFieldsSchema.partial();
export type BuyerAddressFormData = z.infer<typeof buyerAddressSchema>;
