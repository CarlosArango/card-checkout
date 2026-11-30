import type { ComponentPropsWithRef, ReactNode } from 'react';
import { cx } from '../../cx';
import { focusRing, pressable } from '../styles';

const variants = {
  floating: 'bg-surface text-ink shadow-float hover:bg-canvas',
  quiet: 'bg-canvas text-ink hover:bg-line',
} as const;

export type IconButtonProps = Omit<ComponentPropsWithRef<'button'>, 'aria-label' | 'children'> & {
  label: string;
  icon: ReactNode;
  variant?: keyof typeof variants;
};

export function IconButton({
  label,
  icon,
  variant = 'floating',
  type = 'button',
  className,
  ...props
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      className={cx(
        'inline-flex size-11 shrink-0 items-center justify-center rounded-full disabled:cursor-not-allowed disabled:text-muted',
        focusRing,
        pressable,
        variants[variant],
        className,
      )}
      {...props}
    >
      <span aria-hidden="true" className="inline-flex">
        {icon}
      </span>
    </button>
  );
}
