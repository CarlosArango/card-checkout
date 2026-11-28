export type ProductNotFound = { readonly type: 'ProductNotFound'; readonly productId: string };
export type TransactionNotFound = {
  readonly type: 'TransactionNotFound';
  readonly transactionId: string;
};
export type CustomerNotFound = { readonly type: 'CustomerNotFound'; readonly customerId: string };
export type DeliveryNotFound = { readonly type: 'DeliveryNotFound'; readonly deliveryId: string };
export type InsufficientStock = {
  readonly type: 'InsufficientStock';
  readonly productId: string;
  readonly requested: number;
};
export type InvalidStatusTransition = {
  readonly type: 'InvalidStatusTransition';
  readonly from: string;
  readonly to: string;
};
export type IdempotencyKeyTaken = { readonly type: 'IdempotencyKeyTaken'; readonly key: string };
export type GatewayError = { readonly type: 'GatewayError'; readonly reason: string };

export type DomainError =
  | ProductNotFound
  | TransactionNotFound
  | CustomerNotFound
  | DeliveryNotFound
  | InsufficientStock
  | InvalidStatusTransition
  | IdempotencyKeyTaken
  | GatewayError;

export const productNotFound = (productId: string): ProductNotFound => ({
  type: 'ProductNotFound',
  productId,
});
export const transactionNotFound = (transactionId: string): TransactionNotFound => ({
  type: 'TransactionNotFound',
  transactionId,
});
export const customerNotFound = (customerId: string): CustomerNotFound => ({
  type: 'CustomerNotFound',
  customerId,
});
export const deliveryNotFound = (deliveryId: string): DeliveryNotFound => ({
  type: 'DeliveryNotFound',
  deliveryId,
});
export const insufficientStock = (productId: string, requested: number): InsufficientStock => ({
  type: 'InsufficientStock',
  productId,
  requested,
});
export const invalidStatusTransition = (from: string, to: string): InvalidStatusTransition => ({
  type: 'InvalidStatusTransition',
  from,
  to,
});
export const idempotencyKeyTaken = (key: string): IdempotencyKeyTaken => ({
  type: 'IdempotencyKeyTaken',
  key,
});
export const gatewayError = (reason: string): GatewayError => ({ type: 'GatewayError', reason });
