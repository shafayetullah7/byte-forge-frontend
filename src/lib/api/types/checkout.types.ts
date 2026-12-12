import { z } from "zod";

export const paymentMethodSchema = z.enum(["COD", "CARD", "BKASH", "NAGAD", "SSLCOMMERCE"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const MAX_ORDER_NOTES_LENGTH = 1000;

export interface CheckoutPaymentMethodOption {
  key: PaymentMethod;
  displayName: string;
  logoUrl: string | null;
  description: string | null;
}

const moneySchema = z.string().regex(/^\d+(?:\.\d{1,2})?$/);
const checkoutCartItemSchema = z.object({
  id: z.string().min(1),
  variantId: z.string().min(1),
  quantity: z.number().int().positive(),
  price: moneySchema,
  lineTotal: moneySchema,
  productName: z.string(),
  productSlug: z.string(),
  shopId: z.string(),
  shopName: z.string(),
  thumbnail: z.object({ id: z.string(), url: z.string() }).nullable(),
  stockStatus: z.enum(["in_stock", "low_stock", "out_of_stock"]),
  availableQuantity: z.number().int().nonnegative().nullable(),
  variantTitle: z.string().optional(),
  sku: z.string().optional(),
});
const shopPriceBreakdownSchema = z.object({
  shopId: z.string(),
  shopName: z.string(),
  items: z.array(checkoutCartItemSchema),
  itemsSubtotal: moneySchema,
  shippingCost: moneySchema,
});
export const priceBreakdownResponseSchema = z.object({
  breakdown: z.object({
    subtotal: moneySchema,
    shipping: moneySchema,
    tax: moneySchema,
    total: moneySchema,
    shopBreakdowns: z.array(shopPriceBreakdownSchema),
  }),
});
export type PriceBreakdownResponse = z.infer<typeof priceBreakdownResponseSchema>;
export type PriceBreakdown = PriceBreakdownResponse["breakdown"];
export type ShopPriceBreakdown = z.infer<typeof shopPriceBreakdownSchema>;
export type CheckoutCartItem = z.infer<typeof checkoutCartItemSchema>;

export interface PlaceOrderItem {
  id: string;
  orderId: string;
  variantId: string;
  productId: string;
  productName: string;
  variantTitle: string | null;
  sku: string | null;
  unitPrice: string;
  quantity: number;
  subtotal: string;
}

export interface PlaceOrderAddress {
  id: string;
  orderId: string;
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string | null;
  postalCode: string | null;
  country: string;
  companyName: string | null;
  deliveryInstructions: string | null;
}

export interface PlaceOrderStatusHistory {
  id: string;
  orderId: string;
  fromStatus: string | null;
  toStatus: string;
  notes: string | null;
  changedBy: string | null;
}

export interface PlaceOrder {
  id: string;
  orderNumber: string;
  shopId: string;
  shopName: string;
  status: string;
  subtotal: string;
  shippingCost: string;
  tax: string;
  total: string;
  paymentStatus: string;
  paymentMethod: string | null;
  items: PlaceOrderItem[];
  address: PlaceOrderAddress | null;
  statusHistory: PlaceOrderStatusHistory[];
}

/** The command's actual response, including idempotent replay results. */
export const placeOrderResponseSchema = z.object({
  orderGroup: z.object({
    orderGroupId: z.string().min(1),
    orderNumbers: z.array(z.string().min(1)).min(1),
    totalAmount: z.string(),
    orders: z.array(z.object({
      orderId: z.string().min(1),
      orderNumber: z.string().min(1),
      shopId: z.string().min(1),
      shopName: z.string(),
      total: z.string(),
      itemCount: z.number().int().positive(),
    })).min(1),
  }),
});

export type PlaceOrderResponse = z.infer<typeof placeOrderResponseSchema>;
export type PlaceOrderGroup = PlaceOrderResponse["orderGroup"];
