import { z } from 'zod';

export const resolveQrSchema = z.object({
  body: z.object({
    qrData: z.string().trim().min(5, 'Invalid QR code data').max(200),
  }),
});