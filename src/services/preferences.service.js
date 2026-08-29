import { prisma } from '../config/database.js';
import { BadRequestError } from '../utils/errors.js';

const ALLOWED_LANGUAGES = ['en', 'te', 'hi'];

export class PreferencesService {
  async getPreferences(userId) {
    let pref = await prisma.userPreference.findUnique({
      where: { userId },
    });

    if (!pref) {
      pref = await prisma.userPreference.create({
        data: {
          userId,
          language: 'en',
          notificationsEnabled: true,
          orderNotifications: true,
          marketNotifications: true,
          weatherNotifications: true,
          aiNotifications: true,
        },
      });
    }

    return this.mapPreferences(pref);
  }

  async updatePreferences(userId, data) {
    if (data.language !== undefined && !ALLOWED_LANGUAGES.includes(data.language)) {
      throw new BadRequestError('Unsupported language. Allowed languages: en, te, hi');
    }

    const pref = await prisma.userPreference.upsert({
      where: { userId },
      update: {
        language: data.language !== undefined ? data.language : undefined,
        notificationsEnabled:
          data.notificationsEnabled !== undefined ? Boolean(data.notificationsEnabled) : undefined,
        orderNotifications:
          data.orderNotifications !== undefined ? Boolean(data.orderNotifications) : undefined,
        marketNotifications:
          data.marketNotifications !== undefined ? Boolean(data.marketNotifications) : undefined,
        weatherNotifications:
          data.weatherNotifications !== undefined ? Boolean(data.weatherNotifications) : undefined,
        aiNotifications:
          data.aiNotifications !== undefined ? Boolean(data.aiNotifications) : undefined,
      },
      create: {
        userId,
        language: data.language || 'en',
        notificationsEnabled:
          data.notificationsEnabled !== undefined ? Boolean(data.notificationsEnabled) : true,
        orderNotifications:
          data.orderNotifications !== undefined ? Boolean(data.orderNotifications) : true,
        marketNotifications:
          data.marketNotifications !== undefined ? Boolean(data.marketNotifications) : true,
        weatherNotifications:
          data.weatherNotifications !== undefined ? Boolean(data.weatherNotifications) : true,
        aiNotifications:
          data.aiNotifications !== undefined ? Boolean(data.aiNotifications) : true,
      },
    });

    return this.mapPreferences(pref);
  }

  mapPreferences(pref) {
    return {
      language: pref.language || 'en',
      notificationsEnabled: pref.notificationsEnabled,
      orderNotifications: pref.orderNotifications,
      marketNotifications: pref.marketNotifications,
      weatherNotifications: pref.weatherNotifications,
      aiNotifications: pref.aiNotifications,
      updatedAt: pref.updatedAt,
    };
  }
}

export const preferencesService = new PreferencesService();

