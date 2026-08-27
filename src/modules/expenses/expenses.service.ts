import { prisma } from '../../config/database';
import { ForbiddenError, ResourceNotFoundError } from '../../common/errors';

export class ExpenseService {
  async getMyExpenses(farmerId: bigint, month?: number, year?: number) {
    const where: any = { farmerId };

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

  async logExpense(farmerId: bigint, data: {
    category: string;
    amount: number;
    description?: string;
    expenseDate: string;
  }) {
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

  async deleteExpense(farmerId: bigint, id: bigint) {
    const existing = await prisma.expense.findUnique({ where: { id } });
    if (!existing) {
      throw new ResourceNotFoundError('Expense not found');
    }
    if (existing.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to delete this expense');
    }

    await prisma.expense.delete({ where: { id } });
  }
}

export const expenseService = new ExpenseService();
