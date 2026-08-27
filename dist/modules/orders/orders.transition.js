"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderStatusTransitionService = exports.OrderStatusTransitionService = void 0;
const constants_1 = require("../../common/constants");
const errors_1 = require("../../common/errors");
const ALLOWED_TRANSITIONS = {
    [constants_1.OrderStatus.PENDING]: [constants_1.OrderStatus.CONFIRMED, constants_1.OrderStatus.CANCELLED],
    [constants_1.OrderStatus.CONFIRMED]: [constants_1.OrderStatus.PACKED, constants_1.OrderStatus.CANCELLED],
    [constants_1.OrderStatus.PACKED]: [constants_1.OrderStatus.SHIPPED, constants_1.OrderStatus.CANCELLED],
    [constants_1.OrderStatus.SHIPPED]: [constants_1.OrderStatus.OUT_FOR_DELIVERY, constants_1.OrderStatus.RETURNED],
    [constants_1.OrderStatus.OUT_FOR_DELIVERY]: [constants_1.OrderStatus.DELIVERED, constants_1.OrderStatus.RETURNED],
    [constants_1.OrderStatus.DELIVERED]: [constants_1.OrderStatus.RETURNED],
    [constants_1.OrderStatus.CANCELLED]: [],
    [constants_1.OrderStatus.RETURNED]: [constants_1.OrderStatus.REFUNDED],
    [constants_1.OrderStatus.REFUNDED]: [],
};
class OrderStatusTransitionService {
    validateTransition(current, next) {
        if (!current || !next || current === next) {
            throw new errors_1.BadRequestError('Order status cannot change to the same state');
        }
        const allowed = ALLOWED_TRANSITIONS[current] || [];
        if (!allowed.includes(next)) {
            throw new errors_1.BadRequestError(`Invalid order status transition: ${current} → ${next}`);
        }
    }
    validateRoleForTransition(current, next, role, isBuyer) {
        let allowed = false;
        switch (next) {
            case constants_1.OrderStatus.CONFIRMED:
            case constants_1.OrderStatus.PACKED:
                allowed = role === 'SELLER' || role === 'ADMIN';
                break;
            case constants_1.OrderStatus.SHIPPED:
                allowed = role === 'SELLER' || role === 'ADMIN';
                break;
            case constants_1.OrderStatus.OUT_FOR_DELIVERY:
            case constants_1.OrderStatus.DELIVERED:
                allowed = role === 'DELIVERY_PARTNER' || role === 'ADMIN';
                break;
            case constants_1.OrderStatus.RETURNED:
                allowed = (isBuyer && role === 'FARMER') || role === 'DELIVERY_PARTNER' || role === 'ADMIN';
                break;
            case constants_1.OrderStatus.REFUNDED:
                allowed = role === 'ADMIN';
                break;
            case constants_1.OrderStatus.CANCELLED:
                // Buyers / Farmers can cancel their own pending order
                if (current === constants_1.OrderStatus.PENDING && (isBuyer || role === 'FARMER' || role === 'SELLER' || role === 'ADMIN')) {
                    allowed = true;
                }
                else if (role === 'SELLER' || role === 'ADMIN') {
                    allowed = true;
                }
                break;
            default:
                allowed = false;
        }
        if (!allowed) {
            throw new errors_1.ForbiddenError('You do not have permission to perform this order status change');
        }
    }
}
exports.OrderStatusTransitionService = OrderStatusTransitionService;
exports.orderStatusTransitionService = new OrderStatusTransitionService();
