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
   * Retrieves safe farm and agricultural context for an authenticated user
   */
  async getUserFarmContext(userId) {
    if (!userId) return null;

    try {
      const bId = BigInt(userId);
      const [user, farm, crops, livestock] = await Promise.all([
        prisma.user.findUnique({
          where: { id: bId },
          select: { fullName: true, role: true, city: true, state: true },
        }),
        prisma.farm.findUnique({
          where: { ownerId: bId },
        }),
        prisma.crop.findMany({
          where: { farmerId: bId },
          take: 10,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.livestock.findMany({
          where: { farmerId: bId },
          take: 10,
          select: { id: true, name: true, breed: true, healthStatus: true, milkYield: true, vaccinated: true },
        }),
      ]);

      if (!user) return null;

      return {
        userId: String(userId),
        farmerName: user.fullName,
        role: user.role,
        location: {
          village: farm?.village || undefined,
          district: farm?.district || user.city || undefined,
          state: farm?.state || user.state || undefined,
        },
        farm: farm
          ? {
              farmName: farm.farmName,
              soilType: farm.soilType || undefined,
              totalAreaAcres: farm.totalAreaAcres ? Number(farm.totalAreaAcres) : undefined,
              hasIrrigation: farm.hasIrrigation ?? undefined,
              primaryActivity: farm.primaryActivity || undefined,
            }
          : undefined,
        activeCrops: crops.map((c) => ({
          name: c.cropName,
          variety: c.variety || undefined,
          status: c.status,
          areaAcres: c.fieldAreaAcres ? Number(c.fieldAreaAcres) : undefined,
          sowingDate: c.sowingDate ? c.sowingDate.toISOString().split('T')[0] : undefined,
          expectedHarvestDate: c.expectedHarvestDate ? c.expectedHarvestDate.toISOString().split('T')[0] : undefined,
          expectedYieldKg: c.expectedYieldKg ? Number(c.expectedYieldKg) : undefined,
        })),
        livestock: livestock.map((l) => ({
          name: l.name,
          breed: l.breed,
          healthStatus: l.healthStatus,
          milkYield: l.milkYield || undefined,
          vaccinated: l.vaccinated,
        })),
        livestockCount: livestock.length,
      };
    } catch (err) {
      console.warn('[aiTools] Could not load user farm context:', err.message);
      return null;
    }
  }

  /**
   * Retrieves live weather information for the specified location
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
        feelsLikeCelsius: weather.feelsLikeCelsius,
        condition: weather.condition,
        humidity: weather.humidity,
        rainProbability: weather.rainProbability,
        forecast: weather.forecast?.slice(0, 3),
        source: weather.source,
        summary: `Temperature: ${weather.tempCelsius}°C (Feels like ${weather.feelsLikeCelsius}°C), Humidity: ${weather.humidity}%, Rain Chance: ${weather.rainProbability}, Condition: ${weather.condition}. Advisory: ${weather.advisory || 'Normal'} (Source: ${weather.source})`,
      };
    } catch (err) {
      console.warn('[aiTools] Weather service unavailable:', err.message);
      return {
        available: false,
        summary: 'Weather information is temporarily unavailable.',
      };
    }
  }

  /**
   * Retrieves market benchmark prices from the database
   */
  async getMarketPrices(commodity) {
    try {
      const prices = await marketPriceService.getLatestPrices();
      if (!commodity) {
        return prices.slice(0, 6);
      }
      const norm = commodity.toLowerCase();
      const matched = prices.filter(
        (p) => p.commodity.toLowerCase().includes(norm) || norm.includes(p.commodity.toLowerCase())
      );
      return matched.length > 0 ? matched : prices.slice(0, 4);
    } catch (err) {
      console.warn('[aiTools] Market price service unavailable:', err.message);
      return [];
    }
  }

  /**
   * Retrieves government schemes with official external URLs
   */
  async getGovernmentSchemes(query) {
    try {
      const dbSchemes = await prisma.governmentScheme.findMany({
        take: 8,
        orderBy: { highlight: 'desc' },
      });

      if (dbSchemes.length > 0) {
        return dbSchemes.map((s) => ({
          name: s.name,
          category: s.category,
          benefit: s.benefitAmount,
          eligibility: s.eligibilitySummary,
          portalUrl: s.portalUrl,
        }));
      }
    } catch (err) {
      console.warn('[aiTools] DB schemes query fell back to static data:', err.message);
    }

    return GOVERNMENT_SCHEMES_DATA;
  }

  /**
   * Queries the internal agronomy knowledge base
   */
  queryKnowledge(query, intent) {
    const q = (query || '').toLowerCase();

    // Match crop
    for (const [key, crop] of Object.entries(CROPS_KNOWLEDGE)) {
      if (q.includes(key) || q.includes(crop.name.toLowerCase())) {
        return { type: 'crop', data: crop };
      }
    }

    // Match soil
    for (const [key, soil] of Object.entries(SOILS_KNOWLEDGE)) {
      if (q.includes(key) || q.includes(soil.type.toLowerCase())) {
        return { type: 'soil', data: soil };
      }
    }

    // Match disease
    for (const [key, disease] of Object.entries(DISEASES_KNOWLEDGE)) {
      if (q.includes(key) || q.includes(disease.name.toLowerCase())) {
        return { type: 'disease', data: disease };
      }
    }

    // Match livestock
    if (intent === 'LIVESTOCK' || q.includes('cow') || q.includes('cattle') || q.includes('buffalo') || q.includes('feed') || q.includes('milk')) {
      return { type: 'livestock', data: LIVESTOCK_KNOWLEDGE.dairy };
    }

    return null;
  }
}

export const aiTools = new AiTools();
