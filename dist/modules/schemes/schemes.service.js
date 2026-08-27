"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schemeService = exports.SchemeService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
const constants_1 = require("../../common/constants");
class SchemeService {
    async getSchemesForUser(userId) {
        if (!userId) {
            const schemes = await database_1.prisma.governmentScheme.findMany({ orderBy: { code: 'asc' } });
            return schemes.map((scheme) => ({
                id: scheme.id,
                code: scheme.code,
                name: scheme.name,
                category: scheme.category,
                amount: scheme.benefitAmount,
                eligibility: scheme.eligibilitySummary,
                description: scheme.description,
                deadline: scheme.deadline,
                portalUrl: scheme.portalUrl,
                ministry: scheme.ministry,
                highlight: scheme.highlight,
                status: 'Available',
                progress: null,
                currentStep: null,
            }));
        }
        const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new errors_1.ResourceNotFoundError('User not found');
        const [schemes, applications] = await Promise.all([
            database_1.prisma.governmentScheme.findMany({ orderBy: { code: 'asc' } }),
            database_1.prisma.schemeApplication.findMany({ where: { userId } }),
        ]);
        const appMap = new Map();
        for (const app of applications) {
            appMap.set(String(app.schemeId), app);
        }
        return schemes.map((scheme) => {
            const app = appMap.get(String(scheme.id));
            let status = 'Not Eligible';
            let progress = null;
            let currentStep = null;
            if (app) {
                switch (app.status) {
                    case constants_1.SchemeApplicationStatus.APPROVED:
                        status = 'Approved';
                        break;
                    case constants_1.SchemeApplicationStatus.REJECTED:
                        status = 'Rejected';
                        break;
                    default:
                        status = 'Applied';
                        break;
                }
                progress = app.progress;
                currentStep = app.currentStep;
            }
            else if (this.isEligible(scheme, user)) {
                status = 'Eligible';
            }
            return {
                id: scheme.id,
                code: scheme.code,
                name: scheme.name,
                category: scheme.category,
                amount: scheme.benefitAmount,
                eligibility: scheme.eligibilitySummary,
                description: scheme.description,
                deadline: scheme.deadline,
                portalUrl: scheme.portalUrl,
                ministry: scheme.ministry,
                highlight: scheme.highlight,
                status,
                progress,
                currentStep,
            };
        });
    }
    async apply(userId, schemeId) {
        const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new errors_1.ResourceNotFoundError('User not found');
        if (user.role !== constants_1.Role.FARMER) {
            throw new errors_1.ForbiddenError('Only farmers can apply for government schemes');
        }
        const scheme = await database_1.prisma.governmentScheme.findUnique({ where: { id: schemeId } });
        if (!scheme) {
            throw new errors_1.ResourceNotFoundError('Scheme not found');
        }
        const existingApp = await database_1.prisma.schemeApplication.findUnique({
            where: {
                userId_schemeId: {
                    userId,
                    schemeId,
                },
            },
        });
        if (existingApp) {
            throw new errors_1.DuplicateResourceError('You have already applied for this scheme');
        }
        if (!this.isEligible(scheme, user)) {
            throw new errors_1.BadRequestError('You are not eligible for this scheme');
        }
        const app = await database_1.prisma.schemeApplication.create({
            data: {
                userId,
                schemeId,
                status: constants_1.SchemeApplicationStatus.APPLIED,
                progress: 25,
                currentStep: 'Step 1 of 4: Application Submitted',
            },
        });
        return {
            id: scheme.id,
            code: scheme.code,
            name: scheme.name,
            category: scheme.category,
            amount: scheme.benefitAmount,
            eligibility: scheme.eligibilitySummary,
            description: scheme.description,
            deadline: scheme.deadline,
            portalUrl: scheme.portalUrl,
            ministry: scheme.ministry,
            highlight: scheme.highlight,
            status: 'Applied',
            progress: app.progress,
            currentStep: app.currentStep,
        };
    }
    async listAllSchemes() {
        return await database_1.prisma.governmentScheme.findMany({
            orderBy: { code: 'asc' },
        });
    }
    async createScheme(data) {
        const existing = await database_1.prisma.governmentScheme.findUnique({
            where: { code: data.code.toUpperCase() },
        });
        if (existing) {
            throw new errors_1.DuplicateResourceError(`Scheme with code '${data.code}' already exists`);
        }
        return await database_1.prisma.governmentScheme.create({
            data: {
                code: data.code.toUpperCase(),
                name: data.name.trim(),
                category: data.category.trim(),
                benefitAmount: data.benefitAmount.trim(),
                eligibilitySummary: data.eligibilitySummary.trim(),
                description: data.description?.trim() || null,
                deadline: data.deadline.trim(),
                portalUrl: data.portalUrl?.trim() || null,
                ministry: data.ministry?.trim() || null,
                highlight: data.highlight ?? false,
                eligibilityRule: data.eligibilityRule || constants_1.SchemeEligibilityRule.ALL_FARMERS,
            },
        });
    }
    async updateScheme(id, data) {
        const scheme = await database_1.prisma.governmentScheme.findUnique({ where: { id } });
        if (!scheme) {
            throw new errors_1.ResourceNotFoundError(`Scheme not found: ${id}`);
        }
        return await database_1.prisma.governmentScheme.update({
            where: { id },
            data: {
                name: data.name ? data.name.trim() : scheme.name,
                category: data.category ? data.category.trim() : scheme.category,
                benefitAmount: data.benefitAmount ? data.benefitAmount.trim() : scheme.benefitAmount,
                eligibilitySummary: data.eligibilitySummary ? data.eligibilitySummary.trim() : scheme.eligibilitySummary,
                description: data.description !== undefined ? data.description?.trim() || null : scheme.description,
                deadline: data.deadline ? data.deadline.trim() : scheme.deadline,
                portalUrl: data.portalUrl !== undefined ? data.portalUrl?.trim() || null : scheme.portalUrl,
                ministry: data.ministry !== undefined ? data.ministry?.trim() || null : scheme.ministry,
                highlight: data.highlight !== undefined ? data.highlight : scheme.highlight,
                eligibilityRule: data.eligibilityRule || scheme.eligibilityRule,
            },
        });
    }
    async deleteScheme(id) {
        const scheme = await database_1.prisma.governmentScheme.findUnique({ where: { id } });
        if (!scheme) {
            throw new errors_1.ResourceNotFoundError(`Scheme not found: ${id}`);
        }
        await database_1.prisma.governmentScheme.delete({ where: { id } });
    }
    async toggleHighlight(id, highlight) {
        const scheme = await database_1.prisma.governmentScheme.findUnique({ where: { id } });
        if (!scheme) {
            throw new errors_1.ResourceNotFoundError(`Scheme not found: ${id}`);
        }
        return await database_1.prisma.governmentScheme.update({
            where: { id },
            data: { highlight },
        });
    }
    isEligible(scheme, user) {
        if (user.role !== constants_1.Role.FARMER) {
            return false;
        }
        return scheme.eligibilityRule !== constants_1.SchemeEligibilityRule.CLUSTER_ONLY;
    }
}
exports.SchemeService = SchemeService;
exports.schemeService = new SchemeService();
