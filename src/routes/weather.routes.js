import { Router } from 'express';
import { weatherController } from '../controllers/weather.controller.js';

const router = Router();

router.get('/', (req, res, next) => weatherController.getWeather(req, res, next));
router.get('/locations', (req, res, next) => weatherController.getSupportedLocations(req, res, next));

export default router;
