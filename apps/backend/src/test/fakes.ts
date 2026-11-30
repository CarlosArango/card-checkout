import type { Customer } from '../domain/customer/customer';
import type { CustomerRepository } from '../domain/customer/customer-repository.port';
import type { Delivery } from '../domain/delivery/delivery';
import type { DeliveryRepository } from '../domain/delivery/delivery-repository.port';
import type { Acceptance, PaymentGateway } from '../domain/payment/payment-gateway.port';
import type { Product } from '../domain/product/product';
import type { ProductRepository } from '../domain/product/product-repository.port';
import type { Resolution, Transaction } from '../domain/transaction/transaction';
import type { TransactionRepository } from '../domain/transaction/transaction-repository.port';

export const fees = { baseFeeInCents: 250000, deliveryFeeInCents: 800000 };

export const aProduct = (overrides: Partial<Product> = {}): Product => ({
  id: 'p1',
  name: 'Coffee grinder',
  description: 'Burr grinder',
  priceInCents: 100000,
  stock: 5,
  imageUrl: 'https://example.com/grinder.webp',
  ...overrides,
});

export const aCustomer = (overrides: Partial<Customer> = {}): Customer => ({
  id: 'c1',
  email: 'ana@example.com',
  fullName: 'Ana Gómez',
  phone: '3001234567',
  ...overrides,
});

export const aDelivery = (overrides: Partial<Delivery> = {}): Delivery => ({
  id: 'd1',
  transactionId: 't1',
  customerId: 'c1',
  recipientName: 'Ana Gómez',
  phone: '3001234567',
  address: 'Calle 1 # 2-3',
  city: 'Bogotá',
  region: 'Cundinamarca',
  postalCode: '110111',
  status: 'PENDING',
  ...overrides,
});

export const aTransaction = (overrides: Partial<Transaction> = {}): Transaction => ({
  id: 't1',
  reference: 'ref-1',
  idempotencyKey: 'key-1',
  productId: 'p1',
  customerId: 'c1',
  deliveryId: 'd1',
  quantity: 1,
  amountInCents: 100000,
  baseFeeInCents: 250000,
  deliveryFeeInCents: 800000,
  totalInCents: 1150000,
  status: 'PENDING',
  gatewayTransactionId: null,
  cardBrand: 'VISA',
  cardLast4: '4242',
  ...overrides,
});

export const anAcceptance = (): Acceptance => ({
  terms: { token: 'acc_1', url: 'https://example.com/terms.pdf' },
  personalData: { token: 'auth_1', url: 'https://example.com/personal-data.pdf' },
});

export const mockProducts = (): jest.Mocked<ProductRepository> => ({
  findAll: jest.fn(),
  findById: jest.fn(),
});

export const mockCustomers = (): jest.Mocked<CustomerRepository> => ({ findById: jest.fn() });

export const mockDeliveries = (): jest.Mocked<DeliveryRepository> => ({ findById: jest.fn() });

export const mockTransactions = (): jest.Mocked<TransactionRepository> => ({
  findById: jest.fn(),
  findByReference: jest.fn(),
  findByIdempotencyKey: jest.fn(),
  createPending: jest.fn(),
  applyResolution: jest.fn((resolution: Resolution) => Promise.resolve(resolution.transaction)),
});

export const mockGateway = (): jest.Mocked<PaymentGateway> => ({
  getAcceptance: jest.fn(),
  getTokenizationKey: jest.fn(),
  charge: jest.fn(),
  getStatus: jest.fn(),
  confirmEvent: jest.fn(),
});
