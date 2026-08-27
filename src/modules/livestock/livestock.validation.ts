import { z } from 'zod';

export const livestockRequestSchema = z.object({
  name: z.string().min(1, 'Livestock name is required'),
  breed: z.string().min(1, 'Breed is required'),
  age: z.string().optional(),
  weightKg: z.number().positive().optional(),
  healthStatus: z.string().optional(),
  milkYield: z.string().optional(),
  vaccinated: z.boolean().optional(),
  certified: z.boolean().optional(),
  forSale: z.boolean().optional(),
  price: z.number().nonnegative().optional(),
  location: z.string().optional(),
  imageUrl: z.string().optional(),
  notes: z.string().optional(),
});
