import type { CustomerDetails } from '../../domain/customer/customer';
import type { DeliveryAddress } from '../../domain/delivery/delivery';
import type { PaymentGateway } from '../../domain/payment/payment-gateway.port';
import type { ProductRepository } from '../../domain/product/product-repository.port';
import type { Fees } from '../../domain/transaction/totals';
import { calculateTotals } from '../../domain/transaction/totals';
import type { GatewayOutcome, Transaction } from '../../domain/transaction/transaction';
import { resolveTransaction } from '../../domain/transaction/transaction';
import type { TransactionRepository } from '../../domain/transaction/transaction-repository.port';
import type {
  InsufficientStock,
  InvalidStatusTransition,
  ProductNotFound,
} from '../../shared/errors';
import { productNotFound } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, ok } from '../../shared/result';

export type CreateAndPayInput = {
  readonly idempotencyKey: string;
  readonly productId: string;
  readonly quantity: number;
  readonly customer: CustomerDetails;
  readonly delivery: DeliveryAddress;
  readonly card: { readonly token: string; readonly brand: string; readonly last4: string };
  readonly acceptanceToken: string;
  readonly personalDataAuthToken: string;
  readonly installments: number;
};

export type CreateAndPayError = ProductNotFound | InsufficientStock | InvalidStatusTransition;

export type CreateAndPayDeps = {
  readonly transactions: TransactionRepository;
  readonly products: ProductRepository;
  readonly gateway: PaymentGateway;
  readonly fees: Fees;
  readonly generateReference: () => string;
};

export class CreateAndPayTransaction {
  constructor(private readonly deps: CreateAndPayDeps) {}

  async execute(input: CreateAndPayInput): Promise<Result<Transaction, CreateAndPayError>> {
    const { transactions, products, gateway, fees, generateReference } = this.deps;

    const existing = await transactions.findByIdempotencyKey(input.idempotencyKey);
    if (existing) return ok(existing);

    const product = await products.findById(input.productId);
    if (!product) return err(productNotFound(input.productId));

    const created = await transactions.createPending({
      reference: generateReference(),
      idempotencyKey: input.idempotencyKey,
      productId: input.productId,
      quantity: input.quantity,
      totals: calculateTotals(product.priceInCents, input.quantity, fees),
      customer: input.customer,
      delivery: input.delivery,
      card: { brand: input.card.brand, last4: input.card.last4 },
    });
    if (!created.ok) {
      const { error } = created;
      if (error.type === 'IdempotencyKeyTaken') return ok(await this.recordedBy(error.key));
      // A concurrent request with this key may be the one that took the last unit.
      const winner =
        error.type === 'InsufficientStock' &&
        (await transactions.findByIdempotencyKey(input.idempotencyKey));
      return winner ? ok(winner) : err(error);
    }

    const pending = created.value;
    const charge = await gateway.charge({
      reference: pending.reference,
      amountInCents: pending.totalInCents,
      currency: 'COP',
      customerEmail: input.customer.email,
      cardToken: input.card.token,
      acceptanceToken: input.acceptanceToken,
      personalDataAuthToken: input.personalDataAuthToken,
      installments: input.installments,
    });
    // An unclear charge writes nothing: an event may already have recorded its result.
    if (!charge.ok && charge.error.type === 'GatewayError') return ok(pending);
    const outcome: GatewayOutcome = charge.ok ? charge.value : { status: 'ERROR' };

    const resolution = resolveTransaction(pending, outcome);
    if (!resolution.ok) return resolution;
    return ok(await transactions.applyResolution(resolution.value));
  }

  private async recordedBy(idempotencyKey: string): Promise<Transaction> {
    const winner = await this.deps.transactions.findByIdempotencyKey(idempotencyKey);
    if (!winner) throw new Error(`Idempotency key ${idempotencyKey} is taken but not found`);
    return winner;
  }
}
