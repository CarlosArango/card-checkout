import { createHash } from 'node:crypto';
import type {
  Acceptance,
  AcceptanceDocument,
  ChargeRequest,
  GatewayCharge,
  PaymentGateway,
} from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import type { GatewayError } from '../../shared/errors';
import { gatewayError } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, flatMap, map, ok } from '../../shared/result';

export type SandboxSettings = {
  readonly apiUrl: string;
  readonly publicKey: string;
  readonly privateKey: string;
  readonly integritySecret: string;
};

type GatewayTransaction = { readonly id: string; readonly status: string };

export const REQUEST_TIMEOUT_MS = 10_000;

/** The longest acceptance token that `POST /transactions` takes. */
const MAX_TOKEN_LENGTH = 512;

const STATUSES: Readonly<Record<string, TransactionStatus>> = {
  PENDING: 'PENDING',
  APPROVED: 'APPROVED',
  DECLINED: 'DECLINED',
  VOIDED: 'DECLINED',
  ERROR: 'ERROR',
};

export const integritySignature = (
  reference: string,
  amountInCents: number,
  currency: string,
  integritySecret: string,
): string =>
  createHash('sha256')
    .update(`${reference}${amountInCents}${currency}${integritySecret}`)
    .digest('hex');

const toStatus = (status: string): Result<TransactionStatus, GatewayError> => {
  const mapped = STATUSES[status];
  return mapped ? ok(mapped) : err(gatewayError('unknown gateway status'));
};

const field = (value: unknown, name: string): unknown =>
  typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)[name]
    : undefined;

const toTransaction = (body: unknown): GatewayTransaction | undefined => {
  const data = field(body, 'data');
  const id = field(data, 'id');
  const status = field(data, 'status');
  return typeof id === 'string' && id !== '' && typeof status === 'string'
    ? { id, status }
    : undefined;
};

const isHttps = (url: string): boolean => URL.canParse(url) && new URL(url).protocol === 'https:';

const toDocument = (presigned: unknown): AcceptanceDocument | undefined => {
  const token = field(presigned, 'acceptance_token');
  const url = field(presigned, 'permalink');
  if (typeof token !== 'string' || token === '' || token.length > MAX_TOKEN_LENGTH) return;
  return typeof url === 'string' && isHttps(url) ? { token, url } : undefined;
};

const toAcceptance = (body: unknown): Acceptance | undefined => {
  const data = field(body, 'data');
  const terms = toDocument(field(data, 'presigned_acceptance'));
  const personalData = toDocument(field(data, 'presigned_personal_data_auth'));
  return terms && personalData && { terms, personalData };
};

/** Calls the gateway's sandbox API. Error reasons never carry request or response bodies. */
export class SandboxPaymentGateway implements PaymentGateway {
  constructor(
    private readonly settings: SandboxSettings,
    private readonly http: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  getAcceptance(): Promise<Result<Acceptance, GatewayError>> {
    return this.send('acceptance read', '/merchants/info', toAcceptance, {
      headers: { 'x-merchant-public-key': this.settings.publicKey },
    });
  }

  async charge(request: ChargeRequest): Promise<Result<GatewayCharge, GatewayError>> {
    const body = {
      amount_in_cents: request.amountInCents,
      currency: request.currency,
      customer_email: request.customerEmail,
      reference: request.reference,
      signature: integritySignature(
        request.reference,
        request.amountInCents,
        request.currency,
        this.settings.integritySecret,
      ),
      acceptance_token: request.acceptanceToken,
      accept_personal_auth: request.personalDataAuthToken,
      payment_method: {
        type: 'CARD',
        token: request.cardToken,
        installments: request.installments,
      },
    };
    const sent = await this.send('charge', '/transactions', toTransaction, {
      method: 'POST',
      headers: this.privateHeaders(),
      body: JSON.stringify(body),
    });
    return flatMap(sent, (transaction) =>
      map(toStatus(transaction.status), (status) => ({
        gatewayTransactionId: transaction.id,
        status,
      })),
    );
  }

  async getStatus(gatewayTransactionId: string): Promise<Result<TransactionStatus, GatewayError>> {
    const sent = await this.send(
      'status read',
      `/transactions/${encodeURIComponent(gatewayTransactionId)}`,
      toTransaction,
      { method: 'GET', headers: this.privateHeaders() },
    );
    return flatMap(sent, (transaction) => toStatus(transaction.status));
  }

  private privateHeaders(): Record<string, string> {
    return {
      Authorization: `Bearer ${this.settings.privateKey}`,
      'Content-Type': 'application/json',
    };
  }

  private async send<T>(
    action: string,
    path: string,
    read: (body: unknown) => T | undefined,
    init: RequestInit,
  ): Promise<Result<T, GatewayError>> {
    let response: Response;
    try {
      response = await this.http(`${this.settings.apiUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      return err(gatewayError(`${action} failed: gateway unreachable or timed out`));
    }
    if (!response.ok) return err(gatewayError(`${action} rejected (${response.status})`));

    const body: unknown = await response.json().catch(() => undefined);
    const value = read(body);
    return value ? ok(value) : err(gatewayError(`${action} answered unexpectedly`));
  }
}
