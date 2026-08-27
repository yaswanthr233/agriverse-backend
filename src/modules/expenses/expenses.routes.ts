import { Router } from 'express';
import { expenseController } from './expenses.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { expenseRequestSchema } from './expenses.validation';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.FARMER, Role.ADMIN));

router.get('/my', expenseController.getMyExpenses);
router.post('/', validateRequest({ body: expenseRequestSchema }), expenseController.logExpense);
router.delete('/:id', expenseController.deleteExpense);

export default router;
