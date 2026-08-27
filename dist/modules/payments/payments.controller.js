"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentController = exports.PaymentController = void 0;
const payments_service_1 = require("./payments.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class PaymentController {
    getConfig(_req, res) {
        const config = payments_service_1.paymentService.getConfig();
        return res.status(200).json(ApiResponse_1.ApiResponse.success(config, 'Payment config retrieved'));
    }
    async createRazorpayOrder(req, res, next) {
        try {
            const result = await payments_service_1.paymentService.createRazorpayOrder(req.body.items || []);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Razorpay order created'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.PaymentController = PaymentController;
exports.paymentController = new PaymentController();
