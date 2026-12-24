import { z } from 'zod';

export const createTripSchema = z.object({
  name: z.string().trim().min(1, 'Name is required'),
  destination: z.string().trim().min(1, 'Destination is required'),
  startDate: z.iso.date('Start date is required'),
});

export type CreateTripInput = z.infer<typeof createTripSchema>;
