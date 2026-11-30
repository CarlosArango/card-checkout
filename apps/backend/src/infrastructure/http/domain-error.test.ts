import { HttpException } from '@nestjs/common';
import type { DomainError } from '../../shared/errors';
import {
  customerNotFound,
  deliveryNotFound,
  eventRejected,
  gatewayError,
  idempotencyKeyTaken,
  insufficientStock,
  invalidStatusTransition,
  productNotFound,
  transactionNotFound,
} from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { toHttpException, unwrap } from './domain-error';

describe('toHttpException', () => {
  it.each<[DomainError, number, string]>([
    [productNotFound('p1'), 404, 'Product p1 not found'],
    [transactionNotFound('t1'), 404, 'Transaction t1 not found'],
    [customerNotFound('c1'), 404, 'Customer c1 not found'],
    [deliveryNotFound('d1'), 404, 'Delivery d1 not found'],
    [insufficientStock('p1', 1), 409, 'Not enough stock for 1 unit(s)'],
    [
      invalidStatusTransition('APPROVED', 'DECLINED'),
      409,
      'Cannot change status from APPROVED to DECLINED',
    ],
    [eventRejected(), 401, 'The payment event is not genuine'],
    [gatewayError('timeout'), 502, 'The payment gateway is not available'],
  ])('maps %o to %i with its code', (error, status, message) => {
    const exception = toHttpException(error);
    expect(exception.getStatus()).toBe(status);
    expect(exception.getResponse()).toEqual(
      expect.objectContaining({ statusCode: status, message, code: error.type }),
    );
  });

  it('maps a taken idempotency key to a generic 500', () => {
    const exception = toHttpException(idempotencyKeyTaken('key-1'));
    expect(exception.getStatus()).toBe(500);
    expect(exception.getResponse()).toEqual({ statusCode: 500, message: 'Internal Server Error' });
  });
});

describe('unwrap', () => {
  it('returns the value of an ok result', () => {
    expect(unwrap(ok(42))).toBe(42);
  });

  it('throws the mapped exception of an err result', () => {
    expect(() => unwrap(err(productNotFound('p1')))).toThrow(HttpException);
  });
});
