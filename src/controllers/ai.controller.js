import { aiService } from '../services/ai.service.js';
import { aiMemoryService } from '../services/aiMemory.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class AiController {
  async chat(req, res, next) {
    try {
      const { message, language, conversationId, image } = req.body;
      const userId = req.user?.id;

      const result = await aiService.chat({
        message,
        language,
        conversationId,
        userId,
        image,
      });

      res.status(200).json(ApiResponse.success(result));
    } catch (err) {
      next(err);
    }
  }

  async scan(req, res, next) {
    try {
      const type = req.body?.type || req.query?.type || 'crop';
      const language = req.body?.language || req.query?.language || 'en';
      const result = await aiService.scan(type, req.file, language);
      res.status(200).json(ApiResponse.success(result));
    } catch (err) {
      next(err);
    }
  }

  async recommendCrops(req, res, next) {
    try {
      const data = {
        season: req.body?.season || req.query?.season || 'kharif',
        soil: req.body?.soil || req.query?.soil,
        irrigation: req.body?.irrigation || req.query?.irrigation,
        areaAcres: req.body?.areaAcres || req.query?.areaAcres,
      };
      const result = await aiService.recommendCrops(data);
      res.status(200).json(ApiResponse.success(result));
    } catch (err) {
      next(err);
    }
  }

  async clearMemory(req, res, next) {
    try {
      const conversationId = req.params?.conversationId || req.body?.conversationId;
      aiMemoryService.clear(conversationId);
      res.status(200).json(ApiResponse.success(null, 'Conversation memory cleared successfully'));
    } catch (err) {
      next(err);
    }
  }

  async getHistory(req, res, next) {
    try {
      const conversationId = req.params.conversationId;
      const history = aiMemoryService.getHistory(conversationId);
      res.status(200).json(ApiResponse.success(history));
    } catch (err) {
      next(err);
    }
  }
}

export const aiController = new AiController();
