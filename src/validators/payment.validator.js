import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    amount: z
      .number({ invalid_type_error: 'Amount must be a number' })
      .min(10, 'Minimum top-up amount is ₹10')
      .max(50000, 'Maximum single demo top-up is ₹50,000'),
  }),
});

export const verifyPaymentSchema = z.object({
  body: z.object({
    razorpay_order_id: z.string().min(5, 'Order ID is required'),
    razorpay_payment_id: z.string().min(5, 'Payment ID is required'),
    razorpay_signature: z.string().optional().default(''),
  }),
});