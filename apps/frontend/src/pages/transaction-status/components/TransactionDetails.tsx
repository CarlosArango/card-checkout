import type { CardBrand, TransactionResponse } from '@card-checkout/contracts';
import type { ReactNode } from 'react';
import { CardBrandLogo, Price } from '../../../design-system';
import { formatCop } from '../../../domain/money';

export function TransactionDetails({ transaction }: { transaction: TransactionResponse }) {
  return (
    <dl className="m-0 flex w-full flex-col gap-2 rounded-card bg-surface p-5 text-[15px] shadow-float">
      <Row label="Reference">{transaction.reference}</Row>
      <Row label="Card">
        <span className="flex items-center gap-2">
          <CardBrandLogo brand={transaction.cardBrand as CardBrand} />
          Ending in {transaction.cardLast4}
        </span>
      </Row>
      <Row label="Product">{formatCop(transaction.amountInCents)}</Row>
      <Row label="Base fee">{formatCop(transaction.baseFeeInCents)}</Row>
      <Row label="Delivery fee">{formatCop(transaction.deliveryFeeInCents)}</Row>
      <Row label="Total">
        <Price cents={transaction.totalInCents} />
      </Row>
    </dl>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 min-w-0 text-right break-words">{children}</dd>
    </div>
  );
}
