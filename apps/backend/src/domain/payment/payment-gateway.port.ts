import type { GatewayError } from '../../shared/errors';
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

export interface PaymentGateway {
  getAcceptance(): Promise<Result<Acceptance, GatewayError>>;
  charge(request: ChargeRequest): Promise<Result<GatewayCharge, GatewayError>>;
  getStatus(gatewayTransactionId: string): Promise<Result<TransactionStatus, GatewayError>>;
}
