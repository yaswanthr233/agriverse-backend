import { prisma } from '../config/database.js';
import { ForbiddenError, ResourceNotFoundError } from '../utils/errors.js';

export class ExpenseService {
  async getMyExpenses(farmerId, month, year) {
    const where = { farmerId };

    if (year) {
      const startMonth = month ? month - 1 : 0;
      const endMonth = month ? month : 12;
      const startDate = new Date(Date.UTC(year, startMonth, 1));
      const endDate = new Date(Date.UTC(year, endMonth, 0, 23, 59, 59));

      where.expenseDate = {
        gte: startDate,
        lte: endDate,
      };
    }

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { expenseDate: 'desc' },
    });

    return expenses.map((e) => ({
      id: e.id,
      category: e.category,
      amount: Number(e.amount),
      description: e.description,
      expenseDate: e.expenseDate.toISOString().split('T')[0],
      createdAt: e.createdAt,
    }));
  }

  async logExpense(farmerId, data) {
    const expense = await prisma.expense.create({
      data: {
        farmerId,
        category: data.category,
        amount: data.amount,
        description: data.description?.trim() || null,
        expenseDate: new Date(data.expenseDate),
      },
    });

    return {
      id: expense.id,
      category: expense.category,
      amount: Number(expense.amount),
      description: expense.description,
      expenseDate: expense.expenseDate.toISOString().split('T')[0],
      createdAt: expense.createdAt,
    };
  }

  async deleteExpense(farmerId, id) {
    const expense = await prisma.expense.findUnique({ where: { id } });
    if (!expense) {
      throw new ResourceNotFoundError('Expense not found');
    }
    if (expense.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to delete this expense');
    }

    await prisma.expense.delete({ where: { id } });
  }
}

export const expenseService = new ExpenseService();
