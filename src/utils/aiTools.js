import { prisma } from '../config/database.js';
import { weatherService } from '../services/weather.service.js';
import { marketPriceService } from '../services/market.service.js';
import {
  CROPS_KNOWLEDGE,
  SOILS_KNOWLEDGE,
  DISEASES_KNOWLEDGE,
  LIVESTOCK_KNOWLEDGE,
  GOVERNMENT_SCHEMES_DATA,
} from './agricultureKnowledge.js';

export class AiTools {
  /**
   * Tool: getMyFarm
   * Retrieves ONLY essential farm fields using Prisma select.
   * Scoped to authenticated user.
   */
  async getMyFarm(userId) {
    if (!userId) return null;
    try {
      const bId = BigInt(userId);
      const farm = await prisma.farm.findUnique({
        where: { ownerId: bId },
        select: {
          farmName: true,
          soilType: true,
          totalAreaAcres: true,
          hasIrrigation: true,
          village: true,
          district: true,
          state: true,
          primaryActivity: true,
        },
      });

      if (!farm) return null;

      return {
        soilType: farm.soilType || undefined,
        totalAreaAcres: farm.totalAreaAcres ? Number(farm.totalAreaAcres) : undefined,
        hasIrrigation: farm.hasIrrigation ?? undefined,
        location: [farm.village, farm.district, farm.state].filter(Boolean).join(', ') || undefined,
        district: farm.district || undefined,
        state: farm.state || undefined,
      };
    } catch (err) {
      console.warn('[aiTools] getMyFarm error:', err.message);
      return null;
    }
  }

  /**
   * Tool: getMyCrops
   * Retrieves active crops for the authenticated user with minimal fields.
   */
  async getMyCrops(userId) {
    if (!userId) return [];
    try {
      const bId = BigInt(userId);
      const crops = await prisma.crop.findMany({
        where: { farmerId: bId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          cropName: true,
          variety: true,
          status: true,
          fieldAreaAcres: true,
          sowingDate: true,
          expectedHarvestDate: true,
        },
      });

      return crops.map((c) => ({
        cropName: c.cropName,
        variety: c.variety || undefined,
        status: c.status,
        areaAcres: c.fieldAreaAcres ? Number(c.fieldAreaAcres) : undefined,
        sowingDate: c.sowingDate ? c.sowingDate.toISOString().split('T')[0] : undefined,
        expectedHarvestDate: c.expectedHarvestDate ? c.expectedHarvestDate.toISOString().split('T')[0] : undefined,
      }));
    } catch (err) {
      console.warn('[aiTools] getMyCrops error:', err.message);
      return [];
    }
  }

  /**
   * Tool: getMyCrop
   * Retrieves specific crop matching name or status for authenticated user.
   */
  async getMyCrop(userId, cropName) {
    if (!userId) return null;
    try {
      const bId = BigInt(userId);
      const crops = await prisma.crop.findMany({
        where: { farmerId: bId },
        take: 5,
        orderBy: { createdAt: 'desc' },
        select: {
          cropName: true,
          variety: true,
          status: true,
          fieldAreaAcres: true,
          sowingDate: true,
          expectedHarvestDate: true,
        },
      });

      if (crops.length === 0) return null;

      if (cropName) {
        const norm = cropName.toLowerCase().trim();
        const matched = crops.find(
          (c) => c.cropName.toLowerCase().includes(norm) || norm.includes(c.cropName.toLowerCase())
        );
        if (matched) {
          return {
            cropName: matched.cropName,
            variety: matched.variety || undefined,
            status: matched.status,
            areaAcres: matched.fieldAreaAcres ? Number(matched.fieldAreaAcres) : undefined,
            sowingDate: matched.sowingDate ? matched.sowingDate.toISOString().split('T')[0] : undefined,
          };
        }
      }

      // Return primary / latest crop
      const latest = crops[0];
      return {
        cropName: latest.cropName,
        variety: latest.variety || undefined,
        status: latest.status,
        areaAcres: latest.fieldAreaAcres ? Number(latest.fieldAreaAcres) : undefined,
        sowingDate: latest.sowingDate ? latest.sowingDate.toISOString().split('T')[0] : undefined,
      };
    } catch (err) {
      console.warn('[aiTools] getMyCrop error:', err.message);
      return null;
    }
  }

  /**
   * Tool: getMyLivestock
   * Retrieves only essential livestock fields for authenticated user.
   */
  async getMyLivestock(userId) {
    if (!userId) return [];
    try {
      const bId = BigInt(userId);
      const livestock = await prisma.livestock.findMany({
        where: { farmerId: bId },
        take: 5,
        select: {
          name: true,
          breed: true,
          healthStatus: true,
          milkYield: true,
          vaccinated: true,
        },
      });

      return livestock.map((l) => ({
        name: l.name,
        breed: l.breed,
        healthStatus: l.healthStatus,
        milkYield: l.milkYield || undefined,
        vaccinated: l.vaccinated,
      }));
    } catch (err) {
      console.warn('[aiTools] getMyLivestock error:', err.message);
      return [];
    }
  }

  /**
   * Tool: getMarketPrices
   * Retrieves ONLY relevant commodity price records.
   */
  async getMarketPrices(commodity) {
    try {
      const prices = await marketPriceService.getLatestPrices();
      if (!commodity) {
        return prices.slice(0, 4).map((p) => ({
          commodity: p.commodity,
          mandi: p.mandi,
          modalPrice: p.modalPrice,
          trend: p.trend,
        }));
      }

      const norm = commodity.toLowerCase().trim();
      const matched = prices.filter(
        (p) => p.commodity.toLowerCase().includes(norm) || norm.includes(p.commodity.toLowerCase())
      );

      const target = matched.length > 0 ? matched : prices.slice(0, 3);
      return target.map((p) => ({
        commodity: p.commodity,
        mandi: p.mandi,
        modalPrice: p.modalPrice,
        minPrice: p.minPrice,
        maxPrice: p.maxPrice,
        trend: p.trend,
      }));
    } catch (err) {
      console.warn('[aiTools] getMarketPrices error:', err.message);
      return [];
    }
  }

  /**
   * Tool: getGovernmentSchemes
   * Retrieves government schemes with official links using minimal fields.
   */
  async getGovernmentSchemes(query) {
    try {
      const dbSchemes = await prisma.governmentScheme.findMany({
        take: 4,
        orderBy: { highlight: 'desc' },
        select: {
          name: true,
          category: true,
          benefitAmount: true,
          eligibilitySummary: true,
          portalUrl: true,
        },
      });

      if (dbSchemes.length > 0) {
        let list = dbSchemes;
        if (query) {
          const qNorm = query.toLowerCase();
          const filtered = dbSchemes.filter(
            (s) =>
              s.name.toLowerCase().includes(qNorm) ||
              s.category.toLowerCase().includes(qNorm) ||
              s.eligibilitySummary.toLowerCase().includes(qNorm)
          );
          if (filtered.length > 0) list = filtered;
        }

        return list.map((s) => ({
          name: s.name,
          category: s.category,
          benefit: s.benefitAmount,
          eligibility: s.eligibilitySummary,
          portalUrl: s.portalUrl,
        }));
      }
    } catch (err) {
      console.warn('[aiTools] getGovernmentSchemes fallback:', err.message);
    }

    return GOVERNMENT_SCHEMES_DATA.slice(0, 4);
  }

  /**
   * Tool: getMySchemeApplications
   * Retrieves user's active government scheme applications.
   */
  async getMySchemeApplications(userId) {
    if (!userId) return [];
    try {
      const bId = BigInt(userId);
      const apps = await prisma.schemeApplication.findMany({
        where: { applicantId: bId },
        take: 3,
        orderBy: { createdAt: 'desc' },
        select: {
          status: true,
          progress: true,
          currentStep: true,
          scheme: {
            select: { name: true },
          },
        },
      });

      return apps.map((a) => ({
        schemeName: a.scheme?.name || 'Government Scheme',
        status: a.status,
        progress: a.progress,
        currentStep: a.currentStep,
      }));
    } catch (err) {
      console.warn('[aiTools] getMySchemeApplications error:', err.message);
      return [];
    }
  }

  /**
   * Tool: getWeather
   * Retrieves live weather for specified district/state with minimal fields.
   */
  async getWeather(district, state) {
    const locName = district || 'Anand';
    const stateName = state || 'Gujarat';
    try {
      const weather = await weatherService.getWeather(locName, stateName);
      if (!weather || weather.tempCelsius === undefined) {
        return {
          available: false,
          summary: 'Weather information is temporarily unavailable.',
        };
      }
      return {
        available: true,
        location: `${weather.city}, ${weather.state}`,
        tempCelsius: weather.tempCelsius,
        humidity: weather.humidity,
        rainProbability: weather.rainProbability,
        condition: weather.condition,
        advisory: weather.advisory,
        source: weather.source,
      };
    } catch (err) {
      console.warn('[aiTools] getWeather error:', err.message);
      return {
        available: false,
        summary: 'Weather information is temporarily unavailable.',
      };
    }
  }

  /**
   * Query General Agricultural Knowledge
   */
  queryKnowledge(query, intent) {
    const q = (query || '').toLowerCase();

    for (const [key, crop] of Object.entries(CROPS_KNOWLEDGE)) {
      if (q.includes(key) || q.includes(crop.name.toLowerCase())) {
        return { type: 'crop', data: crop };
      }
    }

    for (const [key, soil] of Object.entries(SOILS_KNOWLEDGE)) {
      if (q.includes(key) || q.includes(soil.type.toLowerCase())) {
        return { type: 'soil', data: soil };
      }
    }

    for (const [key, disease] of Object.entries(DISEASES_KNOWLEDGE)) {
      if (q.includes(key) || q.includes(disease.name.toLowerCase())) {
        return { type: 'disease', data: disease };
      }
    }

    if (intent === 'LIVESTOCK' || q.includes('cow') || q.includes('cattle') || q.includes('buffalo') || q.includes('feed') || q.includes('milk')) {
      return { type: 'livestock', data: LIVESTOCK_KNOWLEDGE.dairy };
    }

    return null;
  }
}

export const aiTools = new AiTools();
