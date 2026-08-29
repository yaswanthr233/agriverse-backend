import { Router } from 'express';
import { z } from 'zod';
import { expenseController } from '../controllers/expenses.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const expenseSchema = z.object({
  category: z.enum([
    'SEEDS',
    'FERTILIZERS',
    'PESTICIDES',
    'LABOUR',
    'IRRIGATION',
    'MACHINERY',
    'TRANSPORT',
    'VETERINARY',
    'ELECTRICITY',
    'OTHER',
  ]),
  amount: z.number().positive('Amount must be greater than zero'),
  description: z.string().optional(),
  expenseDate: z.string().min(1, 'Expense date is required'),
});

router.use(authenticate, requireRole(Role.FARMER, Role.ADMIN));

router.get('/my', (req, res, next) => expenseController.getMyExpenses(req, res, next));
router.get('/', (req, res, next) => expenseController.getMyExpenses(req, res, next));
router.post('/', validateRequest({ body: expenseSchema }), (req, res, next) =>
  expenseController.logExpense(req, res, next)
);
router.delete('/:id', (req, res, next) => expenseController.deleteExpense(req, res, next));

export default router;
