"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.expenseRequestSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("../../common/constants");
exports.expenseRequestSchema = zod_1.z.object({
    category: zod_1.z.nativeEnum(constants_1.ExpenseCategory, { errorMap: () => ({ message: 'Invalid expense category' }) }),
    amount: zod_1.z.number().positive('Amount must be positive'),
    description: zod_1.z.string().optional(),
    expenseDate: zod_1.z.string().min(1, 'Expense date is required'),
});
