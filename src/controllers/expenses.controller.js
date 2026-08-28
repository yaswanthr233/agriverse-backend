import { expenseService } from '../services/expenses.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class ExpenseController {
  async getMyExpenses(req, res, next) {
    try {
      const month = req.query.month ? parseInt(req.query.month, 10) : undefined;
      const year = req.query.year ? parseInt(req.query.year, 10) : undefined;
      const expenses = await expenseService.getMyExpenses(req.user.id, month, year);
      res.status(200).json(ApiResponse.success(expenses));
    } catch (err) {
      next(err);
    }
  }

  async logExpense(req, res, next) {
    try {
      const expense = await expenseService.logExpense(req.user.id, req.body);
      res.status(201).json(ApiResponse.success(expense, 'Expense logged successfully'));
    } catch (err) {
      next(err);
    }
  }

  async deleteExpense(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      await expenseService.deleteExpense(req.user.id, id);
      res.status(200).json(ApiResponse.success(null, 'Expense deleted successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const expenseController = new ExpenseController();
