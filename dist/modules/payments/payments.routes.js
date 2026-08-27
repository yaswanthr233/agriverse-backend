"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const payments_controller_1 = require("./payments.controller");
const auth_middleware_1 = require("../../middleware/auth.middleware");
const router = (0, express_1.Router)();
router.get('/config', auth_middleware_1.optionalAuthenticate, payments_controller_1.paymentController.getConfig);
router.post('/razorpay/create-order', auth_middleware_1.authenticate, payments_controller_1.paymentController.createRazorpayOrder);
exports.default = router;
