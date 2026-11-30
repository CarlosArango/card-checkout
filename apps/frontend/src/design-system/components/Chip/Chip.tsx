import { type ComponentPropsWithRef, type KeyboardEvent, useId, useRef } from 'react';
import { cx } from '../../cx';
import { controlBorder, focusRing, pressable } from '../styles';

type ChipProps = Omit<ComponentPropsWithRef<'button'>, 'role'> & { checked: boolean };

export function Chip({ checked, className, type = 'button', ...props }: ChipProps) {
  return (
    <button
      type={type}
      role="radio"
      aria-checked={checked}
      tabIndex={checked ? 0 : -1}
      className={cx(
        'inline-flex min-h-11 items-center justify-center rounded-full px-4.5 text-[15px] font-semibold',
        controlBorder,
        focusRing,
        pressable,
        checked
          ? 'border-ink bg-ink text-surface'
          : 'border-line-strong bg-surface text-ink hover:border-ink',
        className,
      )}
      {...props}
    />
  );
}

export type ChipOption = { value: string; label: string };

type ChipGroupProps = {
  label: string;
  hint?: string;
  options: readonly ChipOption[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

const steps: Partial<Record<string, number>> = {
  ArrowRight: 1,
  ArrowDown: 1,
  ArrowLeft: -1,
  ArrowUp: -1,
};

export function ChipGroup({ label, hint, options, value, onChange, className }: ChipGroupProps) {
  const labelId = useId();
  const hintId = useId();
  const chips = useRef<Array<HTMLButtonElement | null>>([]);
  const checkedIndex = options.findIndex((option) => option.value === value);
  const focusableIndex = checkedIndex === -1 ? 0 : checkedIndex;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = steps[event.key];
    if (step === undefined) return;
    event.preventDefault();
    const next = (focusableIndex + step + options.length) % options.length;
    const option = options[next];
    if (!option) return;
    onChange(option.value);
    chips.current[next]?.focus();
  };

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <span id={labelId} className="text-sm font-semibold text-ink">
        {label}
      </span>
      <div
        role="radiogroup"
        aria-labelledby={labelId}
        aria-describedby={hint ? hintId : undefined}
        onKeyDown={onKeyDown}
        className="flex flex-wrap gap-2"
      >
        {options.map((option, index) => (
          <Chip
            key={option.value}
            ref={(el) => {
              chips.current[index] = el;
            }}
            checked={index === checkedIndex}
            tabIndex={index === focusableIndex ? 0 : -1}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </Chip>
        ))}
      </div>
      {hint && (
        <span id={hintId} className="text-[13px] text-muted">
          {hint}
        </span>
      )}
    </div>
  );
}
