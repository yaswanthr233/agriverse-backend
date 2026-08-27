import { prisma } from '../../config/database';
import { ResourceNotFoundError } from '../../common/errors';

const CATEGORY_COLORS: Record<string, string> = {
  SEEDS: '#10b981',
  FERTILIZERS: '#059669',
  PESTICIDES: '#34d399',
  LABOUR: '#3b82f6',
  IRRIGATION: '#f59e0b',
  MACHINERY: '#8b5cf6',
  TRANSPORT: '#6366f1',
  VETERINARY: '#ec4899',
  ELECTRICITY: '#14b8a6',
  OTHER: '#94a3b8',
};

export class FarmerAnalyticsService {
  async getAnalytics(farmerId: bigint) {
    const farmer = await prisma.user.findUnique({ where: { id: farmerId } });
    if (!farmer) throw new ResourceNotFoundError('User not found');

    const [expenses, crops, livestockCount, orders] = await Promise.all([
      prisma.expense.findMany({ where: { farmerId }, orderBy: { expenseDate: 'desc' } }),
      prisma.crop.findMany({ where: { farmerId }, orderBy: { createdAt: 'desc' } }),
      prisma.livestock.count({ where: { farmerId } }),
      prisma.order.findMany({ where: { buyerId: farmerId } }),
    ]);

    const marketplaceSpend = orders.reduce((sum, o) => sum + Number(o.totalAmount || 0), 0);

    const kpis = this.buildKpis(crops, expenses, livestockCount, marketplaceSpend);
    const monthlyCashflow = this.buildMonthlyCashflow(expenses, crops);
    const expenseBreakdown = this.buildExpenseBreakdown(expenses);
    const yieldTrend = this.buildYieldTrend(crops);

    return {
      kpis,
      monthlyCashflow,
      expenseBreakdown,
      yieldTrend,
    };
  }

  private buildKpis(crops: any[], expenses: any[], livestockCount: number, marketplaceSpend: number) {
    const validYieldCrops = crops.filter(
      (c) => c.expectedYieldKg && c.fieldAreaAcres && c.fieldAreaAcres > 0
    );
    const avgYield =
      validYieldCrops.length > 0
        ? validYieldCrops.reduce((acc, c) => acc + c.expectedYieldKg / c.fieldAreaAcres / 100, 0) /
          validYieldCrops.length
        : 0;

    const totalExpenses = expenses.reduce((sum, e) => sum + Number(e.amount || 0), 0);
    const estimatedIncome = crops
      .filter((c) => c.expectedYieldKg)
      .reduce((sum, c) => sum + Number(c.expectedYieldKg) * 25, 0);

    return [
      {
        label: 'Avg. Crop Yield',
        value: avgYield > 0 ? `${avgYield.toFixed(1)} q/acre` : '—',
        trend: `${crops.length} active crop${crops.length === 1 ? '' : 's'}`,
        color: 'emerald',
      },
      {
        label: 'Est. Crop Value',
        value: this.formatRupee(estimatedIncome),
        trend: 'Based on expected harvest',
        color: 'blue',
      },
      {
        label: 'Total Expenses',
        value: this.formatRupee(totalExpenses),
        trend: `${expenses.length} logged entries`,
        color: 'purple',
      },
      {
        label: 'Livestock & Orders',
        value: `${livestockCount} animals`,
        trend: `Market spend ${this.formatRupee(marketplaceSpend)}`,
        color: 'amber',
      },
    ];
  }

  private buildMonthlyCashflow(expenses: any[], crops: any[]) {
    const now = new Date();
    const start = new Date(now.getFullYear(), now.getMonth() - 5, 1);
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    const rows: { month: string; income: number; expense: number }[] = [];
    const indexMap = new Map<string, number>();

    for (let i = 0; i < 6; i++) {
      const d = new Date(start.getFullYear(), start.getMonth() + i, 1);
      const label = monthNames[d.getMonth()];
      indexMap.set(label, i);
      rows.push({ month: label, income: 0, expense: 0 });
    }

    for (const e of expenses) {
      const d = new Date(e.expenseDate);
      if (d >= start) {
        const label = monthNames[d.getMonth()];
        const idx = indexMap.get(label);
        if (idx !== undefined) {
          rows[idx].expense += Number(e.amount);
        }
      }
    }

    for (const c of crops) {
      if (c.expectedHarvestDate && c.expectedYieldKg) {
        const d = new Date(c.expectedHarvestDate);
        if (d >= start) {
          const label = monthNames[d.getMonth()];
          const idx = indexMap.get(label);
          if (idx !== undefined) {
            rows[idx].income += Number(c.expectedYieldKg) * 25;
          }
        }
      }
    }

    return rows;
  }

  private buildExpenseBreakdown(expenses: any[]) {
    if (expenses.length === 0) return [];

    const totals: Record<string, number> = {};
    let grandTotal = 0;

    for (const e of expenses) {
      const amt = Number(e.amount || 0);
      totals[e.category] = (totals[e.category] || 0) + amt;
      grandTotal += amt;
    }

    if (grandTotal === 0) return [];

    return Object.entries(totals)
      .sort(([, a], [, b]) => b - a)
      .map(([cat, amt]) => ({
        name: cat.replace('_', ' ').toLowerCase(),
        value: Math.round((amt / grandTotal) * 100),
        color: CATEGORY_COLORS[cat] || '#94a3b8',
      }));
  }

  private buildYieldTrend(crops: any[]) {
    return crops
      .filter((c) => c.expectedYieldKg && c.fieldAreaAcres && c.fieldAreaAcres > 0)
      .map((c) => {
        const season = this.inferSeason(c.sowingDate);
        const yieldPerAcre = c.expectedYieldKg / c.fieldAreaAcres / 100;
        return {
          label: `${season} · ${c.cropName}`,
          cropName: c.cropName,
          yieldPerAcre: Math.round(yieldPerAcre * 10) / 10,
        };
      });
  }

  private inferSeason(sowingDate?: Date | null): string {
    if (!sowingDate) return 'Season';
    const m = new Date(sowingDate).getMonth() + 1;
    if (m >= 6 && m <= 10) return 'Kharif';
    if (m >= 11 || m <= 3) return 'Rabi';
    return 'Zaid';
  }

  private formatRupee(val: number): string {
    if (val >= 100000) {
      return `₹${(val / 100000).toFixed(2)} L`;
    }
    return `₹${Math.round(val).toLocaleString('en-IN')}`;
  }
}

export const farmerAnalyticsService = new FarmerAnalyticsService();
