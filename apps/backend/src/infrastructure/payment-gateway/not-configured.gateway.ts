import type { GatewayCharge, PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import type { GatewayError } from '../../shared/errors';
import { gatewayError } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err } from '../../shared/result';

/** Placeholder until the real gateway adapter exists: every charge fails, so nothing is ever approved. */
export class NotConfiguredPaymentGateway implements PaymentGateway {
  charge(): Promise<Result<GatewayCharge, GatewayError>> {
    return Promise.resolve(err(gatewayError('payment gateway not configured')));
  }

  getStatus(): Promise<Result<TransactionStatus, GatewayError>> {
    return Promise.resolve(err(gatewayError('payment gateway not configured')));
  }
}
