import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { orderStatusTransitionService } from '../../src/services/orders.transition.js';
import { OrderStatus, Role } from '../../src/utils/constants.js';
import { BadRequestError, ForbiddenError } from '../../src/utils/errors.js';

describe('Order State Machine', () => {
  test('valid transition: PENDING -> CONFIRMED and CONFIRMED -> PACKED', () => {
    assert.doesNotThrow(() => {
      orderStatusTransitionService.validateTransition(OrderStatus.PENDING, OrderStatus.CONFIRMED);
    });
    assert.doesNotThrow(() => {
      orderStatusTransitionService.validateTransition(OrderStatus.CONFIRMED, OrderStatus.PACKED);
    });
    assert.doesNotThrow(() => {
      orderStatusTransitionService.validateTransition(OrderStatus.PACKED, OrderStatus.SHIPPED);
    });
  });

  test('invalid transition throws BadRequestError', () => {
    assert.throws(
      () => {
        orderStatusTransitionService.validateTransition(OrderStatus.PENDING, OrderStatus.DELIVERED);
      },
      BadRequestError
    );

    assert.throws(
      () => {
        orderStatusTransitionService.validateTransition(OrderStatus.DELIVERED, OrderStatus.PENDING);
      },
      BadRequestError
    );
  });

  test('SELLER role can advance to CONFIRMED, PACKED, SHIPPED', () => {
    assert.doesNotThrow(() => {
      orderStatusTransitionService.validateRoleForTransition(
        OrderStatus.PENDING,
        OrderStatus.CONFIRMED,
        Role.SELLER,
        false
      );
    });
  });

  test('DELIVERY_PARTNER role can transition OUT_FOR_DELIVERY and DELIVERED', () => {
    assert.doesNotThrow(() => {
      orderStatusTransitionService.validateRoleForTransition(
        OrderStatus.SHIPPED,
        OrderStatus.OUT_FOR_DELIVERY,
        Role.DELIVERY_PARTNER,
        false
      );
    });
    assert.doesNotThrow(() => {
      orderStatusTransitionService.validateRoleForTransition(
        OrderStatus.OUT_FOR_DELIVERY,
        OrderStatus.DELIVERED,
        Role.DELIVERY_PARTNER,
        false
      );
    });
  });

  test('unauthorized role transition throws ForbiddenError', () => {
    assert.throws(
      () => {
        orderStatusTransitionService.validateRoleForTransition(
          OrderStatus.PENDING,
          OrderStatus.CONFIRMED,
          Role.FARMER,
          false
        );
      },
      ForbiddenError
    );
  });
});
