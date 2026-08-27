"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const weather_controller_1 = require("./weather.controller");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.get('/locations', weather_controller_1.weatherController.getLocations);
router.get('/', auth_middleware_1.optionalAuthenticate, weather_controller_1.weatherController.getWeather);
exports.default = router;
