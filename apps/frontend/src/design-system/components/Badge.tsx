import type { ReactNode } from 'react';
import { cx } from '../cx';
import { HeartFilledIcon } from './icons';

type BadgeProps = { variant?: 'neutral' | 'stock'; children: ReactNode; className?: string };

export function Badge({ variant = 'neutral', children, className }: BadgeProps) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-bold text-ink',
        variant === 'stock' ? '-rotate-4 bg-butter' : 'bg-line',
        className,
      )}
    >
      {variant === 'stock' && <HeartFilledIcon className="text-primary" />}
      {children}
    </span>
  );
}
