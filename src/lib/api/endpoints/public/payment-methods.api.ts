import { query } from "@solidjs/router";
import { fetcher } from "../../api-client";
import { z } from "zod";
import { paymentMethodSchema } from "../../types/checkout.types";
import { ApiError } from "../../types";

export const publicPaymentMethodSchema = z.object({
  id: z.string().min(1),
  key: paymentMethodSchema,
  displayName: z.string(),
  logoId: z.string().nullable(),
  logoUrl: z.string().nullable(),
  description: z.string().nullable(),
});

export type PublicPaymentMethod = z.infer<typeof publicPaymentMethodSchema>;

export const getActivePaymentMethods = query(
  async (): Promise<PublicPaymentMethod[]> => {
    "use server";
    const data = await fetcher<unknown>("/api/v1/payment-methods");
    const parsed = z.array(publicPaymentMethodSchema).safeParse(data);
    if (!parsed.success) throw new ApiError("Invalid payment method response", 502);
    return parsed.data;
  },
  "public-payment-methods"
);
