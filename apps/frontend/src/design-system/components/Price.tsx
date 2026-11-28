import { formatCop } from '../../domain/money';
import { cx } from '../cx';

const sizes = { sm: 'text-base', md: 'text-xl', lg: 'text-2xl' } as const;

type PriceProps = { cents: number; size?: keyof typeof sizes; className?: string };

export function Price({ cents, size = 'md', className }: PriceProps) {
  return (
    <span className={cx('font-bold tracking-[-0.01em] tabular-nums', sizes[size], className)}>
      {formatCop(cents)}
    </span>
  );
}
