"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expenseService = exports.ExpenseService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
class ExpenseService {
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
        const expenses = await database_1.prisma.expense.findMany({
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
        const expense = await database_1.prisma.expense.create({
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
        const existing = await database_1.prisma.expense.findUnique({ where: { id } });
        if (!existing) {
            throw new errors_1.ResourceNotFoundError('Expense not found');
        }
        if (existing.farmerId !== farmerId) {
            throw new errors_1.ForbiddenError('You do not have permission to delete this expense');
        }
        await database_1.prisma.expense.delete({ where: { id } });
    }
}
exports.ExpenseService = ExpenseService;
exports.expenseService = new ExpenseService();
