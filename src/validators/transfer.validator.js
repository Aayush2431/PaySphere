import { z } from 'zod';

export const createTransferSchema = z.object({
  body: z.object({
    receiverId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid recipient ID'),
    amount: z
      .number({ invalid_type_error: 'Amount must be a number' })
      .positive('Amount must be greater than ₹0')
      .max(100000, 'Maximum single demo transfer is ₹1,00,000'),
    description: z.string().trim().max(200, 'Description too long').optional().default(''),
    type: z.enum(['P2P_TRANSFER', 'QR_PAYMENT']).optional().default('P2P_TRANSFER'),
  }),
});