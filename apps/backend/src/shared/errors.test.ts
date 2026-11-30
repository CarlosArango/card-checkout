import {
  chargeRejected,
  customerNotFound,
  deliveryNotFound,
  eventRejected,
  gatewayError,
  idempotencyKeyTaken,
  insufficientStock,
  invalidStatusTransition,
  productNotFound,
  transactionNotFound,
} from './errors';

describe('DomainError constructors', () => {
  it.each([
    [productNotFound('p1'), { type: 'ProductNotFound', productId: 'p1' }],
    [transactionNotFound('t1'), { type: 'TransactionNotFound', transactionId: 't1' }],
    [customerNotFound('c1'), { type: 'CustomerNotFound', customerId: 'c1' }],
    [deliveryNotFound('d1'), { type: 'DeliveryNotFound', deliveryId: 'd1' }],
    [insufficientStock('p1', 2), { type: 'InsufficientStock', productId: 'p1', requested: 2 }],
    [
      invalidStatusTransition('APPROVED', 'DECLINED'),
      { type: 'InvalidStatusTransition', from: 'APPROVED', to: 'DECLINED' },
    ],
    [idempotencyKeyTaken('k1'), { type: 'IdempotencyKeyTaken', key: 'k1' }],
    [chargeRejected('422'), { type: 'ChargeRejected', reason: '422' }],
    [eventRejected(), { type: 'EventRejected' }],
    [gatewayError('timeout'), { type: 'GatewayError', reason: 'timeout' }],
  ])('builds %o', (actual, expected) => {
    expect(actual).toEqual(expected);
  });
});
