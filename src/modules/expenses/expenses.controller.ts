import { Request, Response, NextFunction } from 'express';
import { expenseService } from './expenses.service';
import { ApiResponse } from '../../common/ApiResponse';

export class ExpenseController {
  async getMyExpenses(req: Request, res: Response, next: NextFunction) {
    try {
      const month = req.query.month ? parseInt(req.query.month as string, 10) : undefined;
      const year = req.query.year ? parseInt(req.query.year as string, 10) : undefined;

      const list = await expenseService.getMyExpenses(req.user!.id, month, year);
      return res.status(200).json(ApiResponse.success(list, 'Expenses retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async logExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await expenseService.logExpense(req.user!.id, req.body);
      return res.status(201).json(ApiResponse.success(item, 'Expense logged successfully'));
    } catch (error) {
      next(error);
    }
  }

  async deleteExpense(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      await expenseService.deleteExpense(req.user!.id, id);
      return res.status(200).json(ApiResponse.success(null, 'Expense deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const expenseController = new ExpenseController();
