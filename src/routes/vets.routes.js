import { Router } from 'express';
import { vetController } from '../controllers/vets.controller.js';

const router = Router();

router.get('/', (req, res, next) => vetController.listVets(req, res, next));

export default router;
