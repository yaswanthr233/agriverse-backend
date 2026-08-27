import { z } from 'zod';
import { CropStatus } from '../../common/constants';

export const cropRequestSchema = z.object({
  cropName: z.string().min(1, 'Crop name is required'),
  variety: z.string().optional(),
  fieldAreaAcres: z.number().positive().optional(),
  sowingDate: z.string().optional(),
  expectedHarvestDate: z.string().optional(),
  status: z.nativeEnum(CropStatus).default(CropStatus.GROWING),
  notes: z.string().optional(),
  expectedYieldKg: z.number().positive().optional(),
});
