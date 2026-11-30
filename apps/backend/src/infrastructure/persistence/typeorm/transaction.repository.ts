import type { DataSource, EntityManager } from 'typeorm';
import { QueryFailedError } from 'typeorm';
import type {
  Resolution,
  Transaction,
  TransactionStatus,
} from '../../../domain/transaction/transaction';
import type {
  CreatePendingError,
  PurchaseDraft,
  TransactionRepository,
} from '../../../domain/transaction/transaction-repository.port';
import { idempotencyKeyTaken, insufficientStock, productNotFound } from '../../../shared/errors';
import type { Result } from '../../../shared/result';
import { err, ok } from '../../../shared/result';
import { isUuid } from './find-by-uuid';

type TransactionRow = {
  id: string;
  reference: string;
  idempotency_key: string;
  product_id: string;
  customer_id: string;
  delivery_id: string;
  quantity: number;
  amount_in_cents: number;
  base_fee_in_cents: number;
  delivery_fee_in_cents: number;
  total_in_cents: number;
  status: TransactionStatus;
  gateway_transaction_id: string | null;
  card_brand: string;
  card_last4: string;
};

const toTransaction = (row: TransactionRow): Transaction => ({
  id: row.id,
  reference: row.reference,
  idempotencyKey: row.idempotency_key,
  productId: row.product_id,
  customerId: row.customer_id,
  deliveryId: row.delivery_id,
  quantity: row.quantity,
  amountInCents: row.amount_in_cents,
  baseFeeInCents: row.base_fee_in_cents,
  deliveryFeeInCents: row.delivery_fee_in_cents,
  totalInCents: row.total_in_cents,
  status: row.status,
  gatewayTransactionId: row.gateway_transaction_id,
  cardBrand: row.card_brand,
  cardLast4: row.card_last4,
});

const SELECT_TRANSACTION = `
  SELECT t.*, d.id AS delivery_id
  FROM transactions t
  JOIN deliveries d ON d.transaction_id = t.id`;

/** Carries an expected failure out of a SQL transaction so it rolls back. */
class Rollback extends Error {
  constructor(readonly reason: CreatePendingError) {
    super(reason.type);
  }
}

const isUniqueViolation = (error: unknown, constraint: string): boolean => {
  if (!(error instanceof QueryFailedError)) return false;
  const driverError = error.driverError as { code?: string; constraint?: string };
  return driverError.code === '23505' && driverError.constraint === constraint;
};

type UpdateResult = [rows: unknown[], affected: number];

export class TypeOrmTransactionRepository implements TransactionRepository {
  constructor(private readonly dataSource: DataSource) {}

  findById(id: string): Promise<Transaction | null> {
    return isUuid(id) ? this.findOne(this.dataSource.manager, 't.id', id) : Promise.resolve(null);
  }

  findByReference(reference: string): Promise<Transaction | null> {
    return this.findOne(this.dataSource.manager, 't.reference', reference);
  }

  findByIdempotencyKey(key: string): Promise<Transaction | null> {
    return this.findOne(this.dataSource.manager, 't.idempotency_key', key);
  }

  async createPending(draft: PurchaseDraft): Promise<Result<Transaction, CreatePendingError>> {
    if (!isUuid(draft.productId)) return err(productNotFound(draft.productId));
    try {
      return ok(await this.dataSource.transaction((manager) => this.insertPending(manager, draft)));
    } catch (error) {
      if (error instanceof Rollback) return err(error.reason);
      throw error;
    }
  }

  applyResolution({ transaction, effects }: Resolution): Promise<Transaction> {
    return this.dataSource.transaction(async (manager) => {
      const [, updated] = await manager.query<UpdateResult>(
        `UPDATE transactions SET status = $2, gateway_transaction_id = $3, updated_at = now()
         WHERE id = $1 AND status = 'PENDING'`,
        [transaction.id, transaction.status, transaction.gatewayTransactionId],
      );
      if (updated === 1 && effects) {
        await manager.query(
          'UPDATE deliveries SET status = $2, updated_at = now() WHERE transaction_id = $1',
          [transaction.id, effects.deliveryStatus],
        );
        if (effects.stockToRelease > 0) {
          await manager.query(
            'UPDATE products SET stock = stock + $2, updated_at = now() WHERE id = $1',
            [transaction.productId, effects.stockToRelease],
          );
        }
      }
      const stored = await this.findOne(manager, 't.id', transaction.id);
      if (!stored) throw new Error(`Transaction ${transaction.id} not found`);
      return stored;
    });
  }

  private async findOne(
    manager: EntityManager,
    column: 't.id' | 't.reference' | 't.idempotency_key',
    value: string,
  ): Promise<Transaction | null> {
    const [row] = await manager.query<TransactionRow[]>(
      `${SELECT_TRANSACTION} WHERE ${column} = $1`,
      [value],
    );
    return row ? toTransaction(row) : null;
  }

  private async insertPending(manager: EntityManager, draft: PurchaseDraft): Promise<Transaction> {
    const { customer, delivery, totals } = draft;

    const [{ id: customerId }] = await manager.query<[{ id: string }]>(
      `INSERT INTO customers (email, full_name, phone) VALUES ($1, $2, $3)
       ON CONFLICT (email) DO UPDATE
         SET full_name = EXCLUDED.full_name, phone = EXCLUDED.phone, updated_at = now()
       RETURNING id`,
      [customer.email, customer.fullName, customer.phone],
    );

    const [, reserved] = await manager.query<UpdateResult>(
      `UPDATE products SET stock = stock - $2, updated_at = now()
       WHERE id = $1 AND stock >= $2`,
      [draft.productId, draft.quantity],
    );
    if (reserved === 0) {
      const exists = await manager.query<unknown[]>('SELECT 1 FROM products WHERE id = $1', [
        draft.productId,
      ]);
      throw new Rollback(
        exists.length > 0
          ? insufficientStock(draft.productId, draft.quantity)
          : productNotFound(draft.productId),
      );
    }

    let row: TransactionRow;
    try {
      [row] = await manager.query<[TransactionRow]>(
        `INSERT INTO transactions (reference, idempotency_key, product_id, customer_id, quantity,
           amount_in_cents, base_fee_in_cents, delivery_fee_in_cents, total_in_cents, status,
           card_brand, card_last4)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'PENDING', $10, $11)
         RETURNING *`,
        [
          draft.reference,
          draft.idempotencyKey,
          draft.productId,
          customerId,
          draft.quantity,
          totals.amountInCents,
          totals.baseFeeInCents,
          totals.deliveryFeeInCents,
          totals.totalInCents,
          draft.card.brand,
          draft.card.last4,
        ],
      );
    } catch (error) {
      if (isUniqueViolation(error, 'transactions_idempotency_key_key')) {
        throw new Rollback(idempotencyKeyTaken(draft.idempotencyKey));
      }
      throw error;
    }

    const [{ id: deliveryId }] = await manager.query<[{ id: string }]>(
      `INSERT INTO deliveries (transaction_id, customer_id, recipient_name, phone, address, city,
         region, postal_code, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'PENDING')
       RETURNING id`,
      [
        row.id,
        customerId,
        delivery.recipientName,
        delivery.phone,
        delivery.address,
        delivery.city,
        delivery.region,
        delivery.postalCode,
      ],
    );

    return toTransaction({ ...row, delivery_id: deliveryId });
  }
}
