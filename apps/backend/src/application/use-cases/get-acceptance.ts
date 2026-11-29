import type { Acceptance, PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { GatewayError } from '../../shared/errors';
import type { Result } from '../../shared/result';

export class GetAcceptance {
  constructor(private readonly gateway: PaymentGateway) {}

  execute(): Promise<Result<Acceptance, GatewayError>> {
    return this.gateway.getAcceptance();
  }
}
