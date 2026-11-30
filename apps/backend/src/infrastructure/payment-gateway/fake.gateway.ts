import type {
  Acceptance,
  ChargeRequest,
  ConfirmedCharge,
  GatewayCharge,
  PaymentGateway,
} from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import type { ChargeRejected, EventRejected, GatewayError } from '../../shared/errors';
import { chargeRejected, eventRejected, gatewayError } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, ok } from '../../shared/result';

type FinalStatus = Exclude<TransactionStatus, 'PENDING'>;

const CARD_TOKEN = /^tok_fake_(\d{4})_\S+$/;
const GATEWAY_ID = /^fake_(APPROVED|DECLINED|ERROR)_\S+$/;

const outcomeFor = (last4: string): FinalStatus => {
  if (last4 === '4242') return 'APPROVED';
  if (last4 === '1111') return 'DECLINED';
  return 'ERROR';
};

/**
 * Stand-in for the real gateway, mirroring its sandbox test cards. The final status is encoded in
 * the gateway id, so it keeps no state between calls or instances.
 */
export class FakePaymentGateway implements PaymentGateway {
  constructor(private readonly generateId: () => string) {}

  getAcceptance(): Promise<Result<Acceptance, GatewayError>> {
    return Promise.resolve(
      ok({
        terms: { token: 'acc_fake', url: 'https://example.com/terms' },
        personalData: { token: 'auth_fake', url: 'https://example.com/personal-data' },
      }),
    );
  }

  getTokenizationKey(): Promise<Result<string, GatewayError>> {
    return Promise.resolve(err(gatewayError('the fake gateway has no tokenization key')));
  }

  charge(request: ChargeRequest): Promise<Result<GatewayCharge, ChargeRejected | GatewayError>> {
    const last4 = CARD_TOKEN.exec(request.cardToken)?.[1];
    if (!last4) return Promise.resolve(err(chargeRejected('unrecognized card token')));
    return Promise.resolve(
      ok({
        gatewayTransactionId: `fake_${outcomeFor(last4)}_${this.generateId()}`,
        status: 'PENDING',
      }),
    );
  }

  getStatus(gatewayTransactionId: string): Promise<Result<TransactionStatus, GatewayError>> {
    const status = GATEWAY_ID.exec(gatewayTransactionId)?.[1] as FinalStatus | undefined;
    if (!status) return Promise.resolve(err(gatewayError('unknown gateway transaction')));
    return Promise.resolve(ok(status));
  }

  confirmEvent(): Promise<Result<ConfirmedCharge | null, EventRejected>> {
    return Promise.resolve(err(eventRejected()));
  }
}
