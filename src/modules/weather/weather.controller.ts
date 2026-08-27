import { Request, Response, NextFunction } from 'express';
import { weatherService } from './weather.service';
import { ApiResponse } from '../../common/ApiResponse';
import { prisma } from '../../config/database';

export class WeatherController {
  async getLocations(_req: Request, res: Response, next: NextFunction) {
    try {
      const locations = weatherService.getSupportedLocations();
      return res.status(200).json(ApiResponse.success(locations, 'Supported weather locations retrieved'));
    } catch (error) {
      next(error);
    }
  }

  async getWeather(req: Request, res: Response, next: NextFunction) {
    try {
      let city = req.query.city as string | undefined;
      let state = req.query.state as string | undefined;
      const lat = req.query.lat ? parseFloat(req.query.lat as string) : undefined;
      const lon = req.query.lon ? parseFloat(req.query.lon as string) : undefined;

      // If user is authenticated and city not explicitly provided, default to user's registered location
      if (req.user && (!city || !city.trim())) {
        const user = await prisma.user.findUnique({
          where: { id: req.user.id },
          select: { city: true, state: true },
        });
        if (user) {
          city = user.city || city;
          state = user.state || state;
        }
      }

      const weather = await weatherService.getWeather(city, state, lat, lon);
      return res.status(200).json(ApiResponse.success(weather, 'Weather retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const weatherController = new WeatherController();
