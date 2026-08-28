import { weatherService } from '../services/weather.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class WeatherController {
  async getWeather(req, res, next) {
    try {
      const city = req.query.city;
      const state = req.query.state;
      const lat = req.query.lat ? parseFloat(req.query.lat) : undefined;
      const lon = req.query.lon ? parseFloat(req.query.lon) : undefined;

      const weather = await weatherService.getWeather(city, state, lat, lon);
      res.status(200).json(ApiResponse.success(weather));
    } catch (err) {
      next(err);
    }
  }

  getSupportedLocations(_req, res, next) {
    try {
      const locations = weatherService.getSupportedLocations();
      res.status(200).json(ApiResponse.success(locations));
    } catch (err) {
      next(err);
    }
  }
}

export const weatherController = new WeatherController();
