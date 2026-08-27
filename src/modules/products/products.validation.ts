import { z } from 'zod';
import { ProductCategory } from '../../common/constants';

export const productRequestSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  price: z.number().positive('Price must be greater than zero'),
  category: z.nativeEnum(ProductCategory, { errorMap: () => ({ message: 'Invalid product category' }) }),
  stock: z.number().int().nonnegative('Stock cannot be negative').default(0),
  unit: z.string().optional(),
  imageUrl: z.string().optional(),
  brand: z.string().optional(),
  isActive: z.boolean().optional().default(true),
});
