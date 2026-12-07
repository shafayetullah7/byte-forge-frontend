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

export interface PriceBreakdown {
  subtotal: string;
  shipping: string;
  tax: string;
  total: string;
  shopBreakdowns: ShopPriceBreakdown[];
}

export interface ShopPriceBreakdown {
  shopId: string;
  shopName: string;
  items: CheckoutCartItem[];
  itemsSubtotal: string;
  shippingCost: string;
}

export interface CheckoutCartItem {
  id: string;
  variantId: string;
  quantity: number;
  price: string;
  lineTotal: string;
  productName: string;
  productSlug: string;
  shopId: string;
  shopName: string;
  thumbnail: { id: string; url: string } | null;
  stockStatus: 'in_stock' | 'low_stock' | 'out_of_stock';
  availableQuantity: number | null;
  variantTitle?: string;
  sku?: string;
}

export interface PriceBreakdownResponse {
  breakdown: PriceBreakdown;
}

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
