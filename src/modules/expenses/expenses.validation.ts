import { z } from 'zod';
import { ExpenseCategory } from '../../common/constants';

export const expenseRequestSchema = z.object({
  category: z.nativeEnum(ExpenseCategory, { errorMap: () => ({ message: 'Invalid expense category' }) }),
  amount: z.number().positive('Amount must be positive'),
  description: z.string().optional(),
  expenseDate: z.string().min(1, 'Expense date is required'),
});
