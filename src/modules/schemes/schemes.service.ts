import { prisma } from '../../config/database';
import {
  BadRequestError,
  DuplicateResourceError,
  ForbiddenError,
  ResourceNotFoundError,
} from '../../common/errors';
import { Role, SchemeApplicationStatus, SchemeEligibilityRule } from '../../common/constants';

export class SchemeService {
  async getSchemesForUser(userId?: bigint) {
    if (!userId) {
      const schemes = await prisma.governmentScheme.findMany({ orderBy: { code: 'asc' } });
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

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new ResourceNotFoundError('User not found');

    const [schemes, applications] = await Promise.all([
      prisma.governmentScheme.findMany({ orderBy: { code: 'asc' } }),
      prisma.schemeApplication.findMany({ where: { userId } }),
    ]);

    const appMap = new Map<string, (typeof applications)[0]>();
    for (const app of applications) {
      appMap.set(String(app.schemeId), app);
    }

    return schemes.map((scheme) => {
      const app = appMap.get(String(scheme.id));
      let status = 'Not Eligible';
      let progress: number | null = null;
      let currentStep: string | null = null;

      if (app) {
        switch (app.status) {
          case SchemeApplicationStatus.APPROVED:
            status = 'Approved';
            break;
          case SchemeApplicationStatus.REJECTED:
            status = 'Rejected';
            break;
          default:
            status = 'Applied';
            break;
        }
        progress = app.progress;
        currentStep = app.currentStep;
      } else if (this.isEligible(scheme, user)) {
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

  async apply(userId: bigint, schemeId: bigint) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new ResourceNotFoundError('User not found');

    if (user.role !== Role.FARMER) {
      throw new ForbiddenError('Only farmers can apply for government schemes');
    }

    const scheme = await prisma.governmentScheme.findUnique({ where: { id: schemeId } });
    if (!scheme) {
      throw new ResourceNotFoundError('Scheme not found');
    }

    const existingApp = await prisma.schemeApplication.findUnique({
      where: {
        userId_schemeId: {
          userId,
          schemeId,
        },
      },
    });

    if (existingApp) {
      throw new DuplicateResourceError('You have already applied for this scheme');
    }

    if (!this.isEligible(scheme, user)) {
      throw new BadRequestError('You are not eligible for this scheme');
    }

    const app = await prisma.schemeApplication.create({
      data: {
        userId,
        schemeId,
        status: SchemeApplicationStatus.APPLIED,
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
    return await prisma.governmentScheme.findMany({
      orderBy: { code: 'asc' },
    });
  }

  async createScheme(data: any) {
    const existing = await prisma.governmentScheme.findUnique({
      where: { code: data.code.toUpperCase() },
    });
    if (existing) {
      throw new DuplicateResourceError(`Scheme with code '${data.code}' already exists`);
    }

    return await prisma.governmentScheme.create({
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
        eligibilityRule: data.eligibilityRule || SchemeEligibilityRule.ALL_FARMERS,
      },
    });
  }

  async updateScheme(id: bigint, data: any) {
    const scheme = await prisma.governmentScheme.findUnique({ where: { id } });
    if (!scheme) {
      throw new ResourceNotFoundError(`Scheme not found: ${id}`);
    }

    return await prisma.governmentScheme.update({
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

  async deleteScheme(id: bigint) {
    const scheme = await prisma.governmentScheme.findUnique({ where: { id } });
    if (!scheme) {
      throw new ResourceNotFoundError(`Scheme not found: ${id}`);
    }
    await prisma.governmentScheme.delete({ where: { id } });
  }

  async toggleHighlight(id: bigint, highlight: boolean) {
    const scheme = await prisma.governmentScheme.findUnique({ where: { id } });
    if (!scheme) {
      throw new ResourceNotFoundError(`Scheme not found: ${id}`);
    }
    return await prisma.governmentScheme.update({
      where: { id },
      data: { highlight },
    });
  }

  private isEligible(scheme: any, user: any): boolean {
    if (user.role !== Role.FARMER) {
      return false;
    }
    return scheme.eligibilityRule !== SchemeEligibilityRule.CLUSTER_ONLY;
  }
}

export const schemeService = new SchemeService();
