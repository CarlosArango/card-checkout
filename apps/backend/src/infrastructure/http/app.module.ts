import { randomUUID } from 'node:crypto';
import type { DynamicModule, OnApplicationShutdown } from '@nestjs/common';
import { Inject, Module } from '@nestjs/common';
import type { DataSource } from 'typeorm';
import { CreateAndPayTransaction } from '../../application/use-cases/create-and-pay-transaction';
import { GetAcceptance } from '../../application/use-cases/get-acceptance';
import { GetCustomer } from '../../application/use-cases/get-customer';
import { GetDelivery } from '../../application/use-cases/get-delivery';
import { GetProduct } from '../../application/use-cases/get-product';
import { GetTokenizationKey } from '../../application/use-cases/get-tokenization-key';
import { HandlePaymentEvent } from '../../application/use-cases/handle-payment-event';
import { ListProducts } from '../../application/use-cases/list-products';
import { SyncTransactionStatus } from '../../application/use-cases/sync-transaction-status';
import type { CustomerRepository } from '../../domain/customer/customer-repository.port';
import type { DeliveryRepository } from '../../domain/delivery/delivery-repository.port';
import type { PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { ProductRepository } from '../../domain/product/product-repository.port';
import type { TransactionRepository } from '../../domain/transaction/transaction-repository.port';
import { paymentGatewayFor } from '../payment-gateway/payment-gateway.factory';
import { TypeOrmCustomerRepository } from '../persistence/typeorm/customer.repository';
import { createDataSource } from '../persistence/typeorm/data-source';
import { TypeOrmDeliveryRepository } from '../persistence/typeorm/delivery.repository';
import { TypeOrmProductRepository } from '../persistence/typeorm/product.repository';
import { TypeOrmTransactionRepository } from '../persistence/typeorm/transaction.repository';
import type { AppConfig } from './config';
import { AcceptanceController } from './controllers/acceptance.controller';
import { CustomersController } from './controllers/customers.controller';
import { DeliveriesController } from './controllers/deliveries.controller';
import { PaymentEventsController } from './controllers/payment-events.controller';
import { ProductsController } from './controllers/products.controller';
import { TokenizationKeyController } from './controllers/tokenization-key.controller';
import { TransactionsController } from './controllers/transactions.controller';
import {
  CONFIG,
  CUSTOMERS,
  DATA_SOURCE,
  DELIVERIES,
  PAYMENT_GATEWAY,
  PRODUCTS,
  TRANSACTIONS,
} from './tokens';

@Module({})
export class AppModule implements OnApplicationShutdown {
  constructor(@Inject(DATA_SOURCE) private readonly dataSource: DataSource) {}

  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      controllers: [
        ProductsController,
        TransactionsController,
        AcceptanceController,
        TokenizationKeyController,
        PaymentEventsController,
        CustomersController,
        DeliveriesController,
      ],
      providers: [
        { provide: CONFIG, useValue: config },
        {
          provide: DATA_SOURCE,
          useFactory: () =>
            createDataSource({
              url: config.databaseUrl,
              poolSize: config.databasePoolSize,
            }).initialize(),
        },
        {
          provide: PRODUCTS,
          useFactory: (ds: DataSource) => new TypeOrmProductRepository(ds),
          inject: [DATA_SOURCE],
        },
        {
          provide: CUSTOMERS,
          useFactory: (ds: DataSource) => new TypeOrmCustomerRepository(ds),
          inject: [DATA_SOURCE],
        },
        {
          provide: DELIVERIES,
          useFactory: (ds: DataSource) => new TypeOrmDeliveryRepository(ds),
          inject: [DATA_SOURCE],
        },
        {
          provide: TRANSACTIONS,
          useFactory: (ds: DataSource) => new TypeOrmTransactionRepository(ds),
          inject: [DATA_SOURCE],
        },
        { provide: PAYMENT_GATEWAY, useFactory: () => paymentGatewayFor(config.paymentGateway) },
        {
          provide: ListProducts,
          useFactory: (products: ProductRepository) => new ListProducts(products),
          inject: [PRODUCTS],
        },
        {
          provide: GetProduct,
          useFactory: (products: ProductRepository) => new GetProduct(products, config.fees),
          inject: [PRODUCTS],
        },
        {
          provide: GetCustomer,
          useFactory: (customers: CustomerRepository) => new GetCustomer(customers),
          inject: [CUSTOMERS],
        },
        {
          provide: GetDelivery,
          useFactory: (deliveries: DeliveryRepository) => new GetDelivery(deliveries),
          inject: [DELIVERIES],
        },
        {
          provide: GetAcceptance,
          useFactory: (gateway: PaymentGateway) => new GetAcceptance(gateway),
          inject: [PAYMENT_GATEWAY],
        },
        {
          provide: GetTokenizationKey,
          useFactory: (gateway: PaymentGateway) => new GetTokenizationKey(gateway),
          inject: [PAYMENT_GATEWAY],
        },
        {
          provide: CreateAndPayTransaction,
          useFactory: (
            transactions: TransactionRepository,
            products: ProductRepository,
            gateway: PaymentGateway,
          ) =>
            new CreateAndPayTransaction({
              transactions,
              products,
              gateway,
              fees: config.fees,
              generateReference: randomUUID,
            }),
          inject: [TRANSACTIONS, PRODUCTS, PAYMENT_GATEWAY],
        },
        {
          provide: SyncTransactionStatus,
          useFactory: (transactions: TransactionRepository, gateway: PaymentGateway) =>
            new SyncTransactionStatus(transactions, gateway),
          inject: [TRANSACTIONS, PAYMENT_GATEWAY],
        },
        {
          provide: HandlePaymentEvent,
          useFactory: (transactions: TransactionRepository, gateway: PaymentGateway) =>
            new HandlePaymentEvent(transactions, gateway),
          inject: [TRANSACTIONS, PAYMENT_GATEWAY],
        },
      ],
    };
  }

  async onApplicationShutdown(): Promise<void> {
    if (this.dataSource.isInitialized) await this.dataSource.destroy();
  }
}
