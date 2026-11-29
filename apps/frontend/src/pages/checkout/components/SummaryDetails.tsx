import type { ProductDetailResponse } from '@card-checkout/contracts';
import type { ReactNode } from 'react';
import { CardBrandLogo, Price } from '../../../design-system';
import { formatCop } from '../../../domain/money';
import type { CheckoutDetails, SubmittedCheckout } from '../../../state/checkout/types';

type SummaryDetailsProps = {
  product: ProductDetailResponse;
  card: SubmittedCheckout;
  installments: number;
  details: CheckoutDetails;
};

export function SummaryDetails({ product, card, installments, details }: SummaryDetailsProps) {
  return (
    <div className="flex flex-col gap-5">
      <dl className="m-0 flex flex-col gap-2 text-[15px]">
        <Row label={product.name}>{formatCop(product.priceInCents)}</Row>
        <Row label="Base fee">{formatCop(product.baseFeeInCents)}</Row>
        <Row label="Delivery fee">{formatCop(product.deliveryFeeInCents)}</Row>
        <div className="mt-1 flex items-baseline justify-between gap-4 border-t border-line pt-3">
          <dt className="text-base font-bold">Total</dt>
          <dd className="m-0">
            <Price cents={product.totalInCents} />
          </dd>
        </div>
      </dl>

      <section className="flex flex-col gap-2">
        <h3 className="m-0 text-base font-bold">Card</h3>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[15px]">
          <CardBrandLogo brand={card.brand} />
          <span>Ending in {card.last4}</span>
          <span className="text-muted">
            {installments === 1 ? '1 installment' : `${installments} installments`}
          </span>
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h3 className="m-0 text-base font-bold">Delivery</h3>
        <address className="flex flex-col text-[15px] break-words not-italic">
          <span>{details.fullName}</span>
          <span>{details.phone}</span>
          <span>{details.address}</span>
          <span>{`${details.city}, ${details.region}, ${details.postalCode}`}</span>
        </address>
      </section>
    </div>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <dt className="text-muted">{label}</dt>
      <dd className="m-0 shrink-0 tabular-nums">{children}</dd>
    </div>
  );
}
