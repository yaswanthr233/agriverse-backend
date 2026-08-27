"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expenseController = exports.ExpenseController = void 0;
const expenses_service_1 = require("./expenses.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class ExpenseController {
    async getMyExpenses(req, res, next) {
        try {
            const month = req.query.month ? parseInt(req.query.month, 10) : undefined;
            const year = req.query.year ? parseInt(req.query.year, 10) : undefined;
            const list = await expenses_service_1.expenseService.getMyExpenses(req.user.id, month, year);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(list, 'Expenses retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async logExpense(req, res, next) {
        try {
            const item = await expenses_service_1.expenseService.logExpense(req.user.id, req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(item, 'Expense logged successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async deleteExpense(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            await expenses_service_1.expenseService.deleteExpense(req.user.id, id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Expense deleted successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ExpenseController = ExpenseController;
exports.expenseController = new ExpenseController();
