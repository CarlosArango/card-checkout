import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from '../cx';
import { controlBorder } from './styles';

export type InputProps = ComponentPropsWithRef<'input'> & {
  invalid?: boolean;
  trailing?: ReactNode;
};

export function Input({ invalid = false, trailing, className, ...props }: InputProps) {
  const input = (
    <input
      aria-invalid={invalid || undefined}
      className={cx(
        'min-h-13 w-full rounded-input bg-surface px-4 font-sans text-base text-ink placeholder:text-muted',
        controlBorder,
        'border-line-strong outline-none transition-colors focus-visible:border-ink focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-ink',
        'aria-invalid:border-2 aria-invalid:border-error disabled:cursor-not-allowed disabled:bg-canvas disabled:text-muted',
        trailing ? 'pr-18' : undefined,
        className,
      )}
      {...props}
    />
  );

  if (!trailing) return input;
  return (
    <div className="relative">
      {input}
      <span className="pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
        {trailing}
      </span>
    </div>
  );
}
