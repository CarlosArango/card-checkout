import type {
  AcceptanceResponse,
  CustomerResponse,
  DeliveryResponse,
  ProductDetailResponse,
  ProductResponse,
  TransactionResponse,
} from '@card-checkout/contracts';
import type { ProductWithFees } from '../../application/use-cases/get-product';
import type { Customer } from '../../domain/customer/customer';
import type { Acceptance } from '../../domain/payment/payment-gateway.port';
import type { Delivery } from '../../domain/delivery/delivery';
import type { Product } from '../../domain/product/product';
import type { Transaction } from '../../domain/transaction/transaction';

export const toProductResponse = (p: Product): ProductResponse => ({
  id: p.id,
  name: p.name,
  description: p.description,
  priceInCents: p.priceInCents,
  stock: p.stock,
  imageUrl: p.imageUrl,
});

export const toProductDetailResponse = (p: ProductWithFees): ProductDetailResponse => ({
  ...toProductResponse(p),
  baseFeeInCents: p.baseFeeInCents,
  deliveryFeeInCents: p.deliveryFeeInCents,
  totalInCents: p.totalInCents,
});

export const toAcceptanceResponse = ({ terms, personalData }: Acceptance): AcceptanceResponse => ({
  terms: { token: terms.token, url: terms.url },
  personalData: { token: personalData.token, url: personalData.url },
});

export const toTransactionResponse = (t: Transaction): TransactionResponse => ({
  id: t.id,
  reference: t.reference,
  status: t.status,
  productId: t.productId,
  customerId: t.customerId,
  deliveryId: t.deliveryId,
  quantity: t.quantity,
  amountInCents: t.amountInCents,
  baseFeeInCents: t.baseFeeInCents,
  deliveryFeeInCents: t.deliveryFeeInCents,
  totalInCents: t.totalInCents,
  cardBrand: t.cardBrand,
  cardLast4: t.cardLast4,
});

export const toCustomerResponse = (c: Customer): CustomerResponse => ({
  id: c.id,
  email: c.email,
  fullName: c.fullName,
  phone: c.phone,
});

export const toDeliveryResponse = (d: Delivery): DeliveryResponse => ({
  id: d.id,
  transactionId: d.transactionId,
  customerId: d.customerId,
  recipientName: d.recipientName,
  phone: d.phone,
  address: d.address,
  city: d.city,
  region: d.region,
  postalCode: d.postalCode,
  status: d.status,
});
