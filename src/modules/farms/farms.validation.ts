import { z } from 'zod';

export const farmRequestSchema = z.object({
  farmName: z.string().min(1, 'Farm name is required'),
  village: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  totalAreaAcres: z.number().positive().optional(),
  primaryActivity: z.string().optional(),
  soilType: z.string().optional(),
  hasIrrigation: z.boolean().optional(),
  imageUrl: z.string().optional(),
});
