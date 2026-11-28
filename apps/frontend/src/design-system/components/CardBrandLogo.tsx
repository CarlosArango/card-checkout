import type { CardBrand } from '@card-checkout/contracts';
import type { ReactNode } from 'react';
import { cx } from '../cx';

const marks: Record<CardBrand, { name: string; mark: ReactNode }> = {
  VISA: { name: 'Visa', mark: <span className="text-xs font-extrabold italic">VISA</span> },
  MASTERCARD: {
    name: 'Mastercard',
    mark: (
      <svg width="28" height="16" viewBox="0 0 34 20" fill="currentColor">
        <circle cx="12" cy="10" r="8" />
        <circle cx="22" cy="10" r="8" fillOpacity="0.45" />
      </svg>
    ),
  },
  AMEX: {
    name: 'American Express',
    mark: <span className="text-[11px] font-extrabold tracking-wide">AMEX</span>,
  },
  DINERS: {
    name: 'Diners Club',
    mark: (
      <svg
        width="22"
        height="16"
        viewBox="0 0 22 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <circle cx="11" cy="8" r="6.5" />
        <path d="M11 2v12" />
      </svg>
    ),
  },
  OTHER: {
    name: 'Card',
    mark: (
      <svg
        width="22"
        height="16"
        viewBox="0 0 22 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      >
        <rect x="1.5" y="1.5" width="19" height="13" rx="2.5" />
        <path d="M1.5 6h19" />
      </svg>
    ),
  },
};

export function CardBrandLogo({ brand, className }: { brand: CardBrand; className?: string }) {
  const { name, mark } = marks[brand];
  return (
    <span
      role="img"
      aria-label={name}
      className={cx(
        'inline-flex h-8 w-12.5 items-center justify-center rounded-lg bg-canvas text-ink',
        className,
      )}
    >
      <span aria-hidden="true" className="inline-flex">
        {mark}
      </span>
    </span>
  );
}
