"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.marketPriceService = exports.MarketPriceService = void 0;
const database_1 = require("../../config/database");
class MarketPriceService {
    async getLatestPrices() {
        const list = await database_1.prisma.marketPrice.findMany({
            orderBy: { commodity: 'asc' },
        });
        const todayStr = new Date().toISOString().split('T')[0];
        return list.map((p) => {
            const pDateStr = p.priceDate ? p.priceDate.toISOString().split('T')[0] : null;
            const isStale = pDateStr ? pDateStr < todayStr : false;
            return {
                id: p.id,
                commodity: p.commodity,
                mandi: p.mandi,
                minPrice: Number(p.minPrice),
                maxPrice: Number(p.maxPrice),
                modalPrice: Number(p.modalPrice),
                trend: p.trend || 'STABLE',
                changePercent: p.changePercent ? Number(p.changePercent) : 0,
                priceDate: pDateStr,
                stale: isStale,
            };
        });
    }
}
exports.MarketPriceService = MarketPriceService;
exports.marketPriceService = new MarketPriceService();
