import type { ReactNode } from 'react';
import { cx } from '../cx';

const tones = {
  info: { dot: 'bg-ink', title: 'text-ink' },
  success: { dot: 'bg-success', title: 'text-success' },
  error: { dot: 'bg-error', title: 'text-error' },
} as const;

type AlertProps = {
  tone?: keyof typeof tones;
  title?: string;
  children: ReactNode;
  className?: string;
};

export function Alert({ tone = 'info', title, children, className }: AlertProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={cx('flex gap-3 rounded-input border border-line bg-canvas px-4 py-3', className)}
    >
      <span
        aria-hidden="true"
        className={cx('mt-1.5 size-2 shrink-0 rounded-full', tones[tone].dot)}
      />
      <div className="flex flex-col gap-0.5 text-[15px] text-ink">
        {title && <strong className={cx('font-bold', tones[tone].title)}>{title}</strong>}
        <div>{children}</div>
      </div>
    </div>
  );
}
