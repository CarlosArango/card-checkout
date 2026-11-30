import type { PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { GatewayError } from '../../shared/errors';
import type { Result } from '../../shared/result';

export class GetTokenizationKey {
  constructor(private readonly gateway: PaymentGateway) {}

  execute(): Promise<Result<string, GatewayError>> {
    return this.gateway.getTokenizationKey();
  }
}
