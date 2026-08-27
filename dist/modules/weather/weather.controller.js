"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.weatherController = exports.WeatherController = void 0;
const weather_service_1 = require("./weather.service");
const ApiResponse_1 = require("../../common/ApiResponse");
const database_1 = require("../../config/database");
class WeatherController {
    async getLocations(_req, res, next) {
        try {
            const locations = weather_service_1.weatherService.getSupportedLocations();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(locations, 'Supported weather locations retrieved'));
        }
        catch (error) {
            next(error);
        }
    }
    async getWeather(req, res, next) {
        try {
            let city = req.query.city;
            let state = req.query.state;
            const lat = req.query.lat ? parseFloat(req.query.lat) : undefined;
            const lon = req.query.lon ? parseFloat(req.query.lon) : undefined;
            // If user is authenticated and city not explicitly provided, default to user's registered location
            if (req.user && (!city || !city.trim())) {
                const user = await database_1.prisma.user.findUnique({
                    where: { id: req.user.id },
                    select: { city: true, state: true },
                });
                if (user) {
                    city = user.city || city;
                    state = user.state || state;
                }
            }
            const weather = await weather_service_1.weatherService.getWeather(city, state, lat, lon);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(weather, 'Weather retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.WeatherController = WeatherController;
exports.weatherController = new WeatherController();
