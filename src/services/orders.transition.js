import { OrderStatus } from '../utils/constants.js';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';

const ALLOWED_TRANSITIONS = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.PACKED, OrderStatus.CANCELLED],
  [OrderStatus.PACKED]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.RETURNED],
  [OrderStatus.OUT_FOR_DELIVERY]: [OrderStatus.DELIVERED, OrderStatus.RETURNED],
  [OrderStatus.DELIVERED]: [OrderStatus.RETURNED],
  [OrderStatus.CANCELLED]: [],
  [OrderStatus.RETURNED]: [OrderStatus.REFUNDED],
  [OrderStatus.REFUNDED]: [],
};

export class OrderStatusTransitionService {
  validateTransition(current, next) {
    if (!current || !next || current === next) {
      throw new BadRequestError('Order status cannot change to the same state');
    }

    const allowed = ALLOWED_TRANSITIONS[current] || [];
    if (!allowed.includes(next)) {
      throw new BadRequestError(`Invalid order status transition: ${current} → ${next}`);
    }
  }

  validateRoleForTransition(current, next, role, isBuyer) {
    let allowed = false;

    switch (next) {
      case OrderStatus.CONFIRMED:
      case OrderStatus.PACKED:
        allowed = role === 'SELLER' || role === 'ADMIN';
        break;
      case OrderStatus.SHIPPED:
        allowed = role === 'SELLER' || role === 'ADMIN';
        break;
      case OrderStatus.OUT_FOR_DELIVERY:
      case OrderStatus.DELIVERED:
        allowed = role === 'DELIVERY_PARTNER' || role === 'ADMIN';
        break;
      case OrderStatus.RETURNED:
        allowed = (isBuyer && role === 'FARMER') || role === 'DELIVERY_PARTNER' || role === 'ADMIN';
        break;
      case OrderStatus.REFUNDED:
        allowed = role === 'ADMIN';
        break;
      case OrderStatus.CANCELLED:
        if (current === OrderStatus.PENDING && (isBuyer || role === 'FARMER' || role === 'SELLER' || role === 'ADMIN')) {
          allowed = true;
        } else if (role === 'SELLER' || role === 'ADMIN') {
          allowed = true;
        }
        break;
      default:
        allowed = false;
    }

    if (!allowed) {
      throw new ForbiddenError('You do not have permission to perform this order status change');
    }
  }
}

export const orderStatusTransitionService = new OrderStatusTransitionService();
