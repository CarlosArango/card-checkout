import type { ChargeRejected, EventRejected, GatewayError } from '../../shared/errors';
import type { Result } from '../../shared/result';
import type { TransactionStatus } from '../transaction/transaction';

export type ChargeRequest = {
  readonly reference: string;
  readonly amountInCents: number;
  readonly currency: 'COP';
  readonly customerEmail: string;
  readonly cardToken: string;
  readonly acceptanceToken: string;
  readonly personalDataAuthToken: string;
  readonly installments: number;
};

export type GatewayCharge = {
  readonly gatewayTransactionId: string;
  readonly status: TransactionStatus;
};

export type AcceptanceDocument = { readonly token: string; readonly url: string };

export type Acceptance = {
  readonly terms: AcceptanceDocument;
  readonly personalData: AcceptanceDocument;
};

/** A transaction as the gateway reports it when asked, not as an event claims it. */
export type ConfirmedCharge = GatewayCharge & {
  readonly reference: string;
  readonly amountInCents: number;
  readonly currency: string;
};

export interface PaymentGateway {
  getAcceptance(): Promise<Result<Acceptance, GatewayError>>;
  /** The public key, as the gateway sends it, with which the browser encrypts a card. */
  getTokenizationKey(): Promise<Result<string, GatewayError>>;
  /** `GatewayError` means the result is unclear: the gateway may have charged. */
  charge(request: ChargeRequest): Promise<Result<GatewayCharge, ChargeRejected | GatewayError>>;
  getStatus(gatewayTransactionId: string): Promise<Result<TransactionStatus, GatewayError>>;
  /** Proves an event genuine and reads its transaction back; null if it is another kind of event. */
  confirmEvent(
    event: unknown,
  ): Promise<Result<ConfirmedCharge | null, EventRejected | GatewayError>>;
}
