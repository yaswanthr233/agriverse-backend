import { prisma } from '../config/database.js';
import { ForbiddenError, ResourceNotFoundError } from '../utils/errors.js';

const CATEGORY_LABELS = {
  SEEDS: 'Seeds',
  FERTILIZERS: 'Fertilizers',
  PESTICIDES: 'Pesticides',
  LABOUR: 'Labour',
  IRRIGATION: 'Irrigation',
  MACHINERY: 'Machinery',
  TRANSPORT: 'Transport',
  VETERINARY: 'Veterinary',
  ELECTRICITY: 'Electricity',
  OTHER: 'Other',
};

export class ExpenseService {
  formatExpense(e) {
    return {
      id: Number(e.id),
      farmerId: Number(e.farmerId),
      category: e.category,
      categoryLabel: CATEGORY_LABELS[e.category] || e.category,
      amount: Number(e.amount),
      description: e.description || null,
      expenseDate: e.expenseDate ? e.expenseDate.toISOString().split('T')[0] : '',
      createdAt: e.createdAt ? e.createdAt.toISOString() : new Date().toISOString(),
    };
  }

  async getMyExpenses(farmerId, month, year) {
    const where = { farmerId };

    if (year && year > 0) {
      const startMonth = month && month > 0 ? month - 1 : 0;
      const endMonth = month && month > 0 ? month : 12;
      const startDate = new Date(Date.UTC(year, startMonth, 1));
      const endDate = new Date(Date.UTC(year, endMonth, 0, 23, 59, 59, 999));

      where.expenseDate = {
        gte: startDate,
        lte: endDate,
      };
    } else if (month && month > 0) {
      const curYear = new Date().getFullYear();
      const startDate = new Date(Date.UTC(curYear, month - 1, 1));
      const endDate = new Date(Date.UTC(curYear, month, 0, 23, 59, 59, 999));
      where.expenseDate = {
        gte: startDate,
        lte: endDate,
      };
    }

    const expenses = await prisma.expense.findMany({
      where,
      orderBy: { expenseDate: 'desc' },
    });

    return expenses.map((e) => this.formatExpense(e));
  }

  async logExpense(farmerId, data) {
    const expense = await prisma.expense.create({
      data: {
        farmerId,
        category: data.category,
        amount: Number(data.amount),
        description: data.description?.trim() || null,
        expenseDate: new Date(data.expenseDate),
      },
    });

    return this.formatExpense(expense);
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
