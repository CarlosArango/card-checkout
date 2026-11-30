import { type ComponentPropsWithRef, type MouseEvent, useId } from 'react';
import { cx } from '../../cx';
import { LoadingDots } from '../Spinner';
import { controlBorder, focusRing, pressable } from '../styles';

const variants = {
  primary:
    'bg-primary text-on-primary hover:bg-primary-pressed active:bg-primary-pressed disabled:bg-line disabled:text-muted',
  secondary: cx(
    controlBorder,
    'border-ink bg-surface text-ink hover:bg-canvas disabled:border-line disabled:bg-line disabled:text-muted',
  ),
} as const;

/** Button classes, for links that look like buttons. */
export function buttonStyles(
  variant: keyof typeof variants = 'primary',
  fullWidth = false,
): string {
  return cx(
    'relative inline-flex min-h-13 items-center justify-center rounded-full px-6.5 text-base font-bold no-underline',
    focusRing,
    pressable,
    variants[variant],
    fullWidth && 'w-full',
  );
}

export type ButtonProps = ComponentPropsWithRef<'button'> & {
  variant?: keyof typeof variants;
  loading?: boolean;
  disabledReason?: string;
  fullWidth?: boolean;
};

export function Button({
  variant = 'primary',
  loading = false,
  disabledReason,
  fullWidth = false,
  type = 'button',
  className,
  children,
  onClick,
  disabled,
  'aria-describedby': describedBy,
  ...props
}: ButtonProps) {
  const reasonId = useId();
  const showReason = Boolean(disabled && disabledReason);

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  const button = (
    <button
      type={type}
      disabled={disabled}
      aria-busy={loading || undefined}
      aria-disabled={loading || undefined}
      aria-describedby={cx(describedBy, showReason && reasonId) || undefined}
      onClick={handleClick}
      className={cx(
        buttonStyles(variant, fullWidth),
        'disabled:cursor-not-allowed',
        loading && 'cursor-progress',
        className,
      )}
      {...props}
    >
      <span className={cx(loading && 'invisible')}>{children}</span>
      {loading && <LoadingDots className="absolute inset-0 justify-center" />}
    </button>
  );

  if (!showReason) return button;
  return (
    <div className={cx('flex flex-col gap-2', fullWidth && 'w-full')}>
      {button}
      <p id={reasonId} className="m-0 text-sm text-muted">
        {disabledReason}
      </p>
    </div>
  );
}
