import { Router } from 'express';
import { weatherController } from './weather.controller';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

const router = Router();

router.get('/locations', weatherController.getLocations);
router.get('/', optionalAuthenticate, weatherController.getWeather);

export default router;
