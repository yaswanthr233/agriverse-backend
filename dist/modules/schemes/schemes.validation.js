"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schemeRequestSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("../../common/constants");
exports.schemeRequestSchema = zod_1.z.object({
    code: zod_1.z.string().min(2, 'Code is required'),
    name: zod_1.z.string().min(2, 'Name is required'),
    category: zod_1.z.string().min(1, 'Category is required'),
    benefitAmount: zod_1.z.string().min(1, 'Benefit amount is required'),
    eligibilitySummary: zod_1.z.string().min(1, 'Eligibility summary is required'),
    description: zod_1.z.string().optional(),
    deadline: zod_1.z.string().min(1, 'Deadline is required'),
    portalUrl: zod_1.z.string().optional(),
    ministry: zod_1.z.string().optional(),
    highlight: zod_1.z.boolean().optional().default(false),
    eligibilityRule: zod_1.z.nativeEnum(constants_1.SchemeEligibilityRule).default(constants_1.SchemeEligibilityRule.ALL_FARMERS),
});
