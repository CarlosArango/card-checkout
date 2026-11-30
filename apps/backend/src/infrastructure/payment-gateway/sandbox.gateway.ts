import { createHash } from 'node:crypto';
import type {
  Acceptance,
  AcceptanceDocument,
  ChargeRequest,
  ConfirmedCharge,
  GatewayCharge,
  PaymentGateway,
} from '../../domain/payment/payment-gateway.port';
import type { TransactionStatus } from '../../domain/transaction/transaction';
import type { ChargeRejected, EventRejected, GatewayError } from '../../shared/errors';
import { chargeRejected, eventRejected, gatewayError } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, flatMap, map, mapErr, ok } from '../../shared/result';
import { field, genuineProperties } from './event-signature';

export type SandboxSettings = {
  readonly apiUrl: string;
  readonly publicKey: string;
  readonly privateKey: string;
  readonly integritySecret: string;
  readonly eventsSecret: string;
};

type SendFailure = { readonly reason: string; readonly httpStatus?: number };

type GatewayTransaction = { readonly id: string; readonly status: string };

export const REQUEST_TIMEOUT_MS = 10_000;

/** The longest acceptance token that `POST /transactions` takes. */
const MAX_TOKEN_LENGTH = 512;

const MAX_KEY_LENGTH = 4096;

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
  const mapped = Object.hasOwn(STATUSES, status) ? STATUSES[status] : undefined;
  return mapped ? ok(mapped) : err(gatewayError('unknown gateway status'));
};

const toTransaction = (body: unknown): GatewayTransaction | undefined => {
  const data = field(body, 'data');
  const id = field(data, 'id');
  const status = field(data, 'status');
  return typeof id === 'string' && id !== '' && typeof status === 'string'
    ? { id, status }
    : undefined;
};

type GatewayPurchase = GatewayTransaction & {
  readonly reference: string;
  readonly amountInCents: number;
  readonly currency: string;
};

const toPurchase =
  (expectedId: string) =>
  (body: unknown): GatewayPurchase | undefined => {
    const transaction = toTransaction(body);
    const data = field(body, 'data');
    const reference = field(data, 'reference');
    const amountInCents = field(data, 'amount_in_cents');
    const currency = field(data, 'currency');
    if (transaction?.id !== expectedId || typeof reference !== 'string') return;
    if (typeof amountInCents !== 'number' || !Number.isSafeInteger(amountInCents)) return;
    return typeof currency === 'string'
      ? { ...transaction, reference, amountInCents, currency }
      : undefined;
  };

const toGatewayError = ({ reason }: SendFailure): GatewayError => gatewayError(reason);

/** Only a client error proves the gateway did not charge; a 408 may follow a charge. */
const toChargeFailure = (failure: SendFailure): ChargeRejected | GatewayError => {
  const { httpStatus = 0, reason } = failure;
  const rejected = httpStatus >= 400 && httpStatus < 500 && httpStatus !== 408;
  return rejected ? chargeRejected(reason) : gatewayError(reason);
};

const transactionPath = (id: string): string => `/transactions/${encodeURIComponent(id)}`;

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

/** Not parsed: the gateway's PEM has spaces for line breaks, which Node rejects and `jose` takes. */
const toTokenizationKey = (body: unknown): string | undefined => {
  const key = field(field(body, 'data'), 'publicKey');
  return typeof key === 'string' && key.length <= MAX_KEY_LENGTH ? key : undefined;
};

/** Calls the gateway's sandbox API. Error reasons never carry request or response bodies. */
export class SandboxPaymentGateway implements PaymentGateway {
  constructor(
    private readonly settings: SandboxSettings,
    private readonly http: typeof fetch = (input, init) => fetch(input, init),
  ) {}

  async getAcceptance(): Promise<Result<Acceptance, GatewayError>> {
    const sent = await this.send('acceptance read', '/merchants/info', toAcceptance, {
      headers: { 'x-merchant-public-key': this.settings.publicKey },
    });
    return mapErr(sent, toGatewayError);
  }

  async getTokenizationKey(): Promise<Result<string, GatewayError>> {
    const sent = await this.send(
      'tokenization key read',
      '/tokens/keys/tokenization',
      toTokenizationKey,
      { headers: { Authorization: `Bearer ${this.settings.publicKey}` } },
    );
    return mapErr(sent, toGatewayError);
  }

  async charge(
    request: ChargeRequest,
  ): Promise<Result<GatewayCharge, ChargeRejected | GatewayError>> {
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
    return map(mapErr(sent, toChargeFailure), ({ id, status }) => {
      const known = toStatus(status);
      return { gatewayTransactionId: id, status: known.ok ? known.value : 'PENDING' };
    });
  }

  async getStatus(gatewayTransactionId: string): Promise<Result<TransactionStatus, GatewayError>> {
    const sent = await this.send(
      'status read',
      transactionPath(gatewayTransactionId),
      toTransaction,
      { method: 'GET', headers: this.privateHeaders() },
    );
    return flatMap(mapErr(sent, toGatewayError), (transaction) => toStatus(transaction.status));
  }

  async confirmEvent(
    event: unknown,
  ): Promise<Result<ConfirmedCharge | null, EventRejected | GatewayError>> {
    const properties = genuineProperties(event, this.settings.eventsSecret);
    if (!properties || field(event, 'environment') !== 'test') return err(eventRejected());
    if (field(event, 'event') !== 'transaction.updated') return ok(null);

    const id = field(field(field(event, 'data'), 'transaction'), 'id');
    if (!properties.includes('transaction.id') || typeof id !== 'string' || id === '') {
      return err(eventRejected());
    }
    const sent = await this.send('event read', transactionPath(id), toPurchase(id), {
      method: 'GET',
      headers: this.privateHeaders(),
    });
    return flatMap(mapErr(sent, toGatewayError), ({ id: gatewayTransactionId, status, ...rest }) =>
      map(toStatus(status), (known) => ({ ...rest, gatewayTransactionId, status: known })),
    );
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
  ): Promise<Result<T, SendFailure>> {
    let response: Response;
    try {
      response = await this.http(`${this.settings.apiUrl}${path}`, {
        ...init,
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      return err({ reason: `${action} failed: gateway unreachable or timed out` });
    }
    if (!response.ok) {
      return err({
        reason: `${action} rejected (${response.status})`,
        httpStatus: response.status,
      });
    }

    const body: unknown = await response.json().catch(() => undefined);
    const value = read(body);
    return value ? ok(value) : err({ reason: `${action} answered unexpectedly` });
  }
}
