"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const ai_controller_1 = require("./ai.controller");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const upload = (0, multer_1.default)({
    storage: multer_1.default.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});
const router = (0, express_1.Router)();
router.use(auth_middleware_1.optionalAuthenticate);
router.post('/chat', ai_controller_1.aiController.chat);
router.post('/scan', upload.single('image'), ai_controller_1.aiController.scan);
router.post('/recommend-crops', ai_controller_1.aiController.recommendCrops);
exports.default = router;
