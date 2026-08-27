"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const multer_1 = __importDefault(require("multer"));
const path_1 = __importDefault(require("path"));
const fs_1 = __importDefault(require("fs"));
const auth_controller_1 = require("./auth.controller");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const validation_middleware_1 = require("../../middleware/validation.middleware");
const auth_validation_1 = require("./auth.validation");
const uploadDir = path_1.default.resolve(process.cwd(), 'uploads', 'avatars');
if (!fs_1.default.existsSync(uploadDir)) {
    fs_1.default.mkdirSync(uploadDir, { recursive: true });
}
const storage = multer_1.default.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },
    filename: (_req, file, cb) => {
        const ext = path_1.default.extname(file.originalname);
        const uniqueName = `avatar_${Date.now()}_${Math.round(Math.random() * 1e9)}${ext}`;
        cb(null, uniqueName);
    },
});
const upload = (0, multer_1.default)({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (_req, file, cb) => {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        }
        else {
            cb(new Error('Only image files are permitted for avatar upload'));
        }
    },
});
const router = (0, express_1.Router)();
router.post('/register', (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.registerSchema }), auth_controller_1.authController.register);
router.post('/login', (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.loginSchema }), auth_controller_1.authController.login);
router.post('/refresh', (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.refreshSchema }), auth_controller_1.authController.refresh);
router.post('/logout', auth_controller_1.authController.logout);
router.post('/logout-all', auth_middleware_1.authenticate, auth_controller_1.authController.logoutAll);
router.get('/me', auth_middleware_1.authenticate, auth_controller_1.authController.getMe);
router.put('/me', auth_middleware_1.authenticate, (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.updateProfileSchema }), auth_controller_1.authController.updateMe);
router.patch('/me/password', auth_middleware_1.authenticate, (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.changePasswordSchema }), auth_controller_1.authController.changePassword);
router.post('/me/avatar', auth_middleware_1.authenticate, upload.fields([{ name: 'avatar', maxCount: 1 }, { name: 'file', maxCount: 1 }]), auth_controller_1.authController.updateAvatar);
router.get('/sessions', auth_middleware_1.authenticate, auth_controller_1.authController.getSessions);
router.delete('/sessions/:sessionId', auth_middleware_1.authenticate, auth_controller_1.authController.revokeSession);
router.post('/forgot-password', (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.forgotPasswordSchema }), auth_controller_1.authController.forgotPassword);
router.post('/verify-otp', (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.verifyOtpSchema }), auth_controller_1.authController.verifyOtp);
router.post('/reset-password', (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.resetPasswordSchema }), auth_controller_1.authController.resetPassword);
router.post('/resend-otp', (0, validation_middleware_1.validateRequest)({ body: auth_validation_1.resendOtpSchema }), auth_controller_1.authController.resendOtp);
exports.default = router;
