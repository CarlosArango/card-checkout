import { randomUUID } from 'node:crypto';
import type { PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { PaymentGatewayConfig } from '../http/config';
import { FakePaymentGateway } from './fake.gateway';
import { SandboxPaymentGateway } from './sandbox.gateway';

export const paymentGatewayFor = (config: PaymentGatewayConfig): PaymentGateway =>
  config.kind === 'sandbox'
    ? new SandboxPaymentGateway(config)
    : new FakePaymentGateway(randomUUID);
