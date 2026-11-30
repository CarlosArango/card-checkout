import { useId } from 'react';
import { cx } from '../../cx';
import { Input, type InputProps } from '../Input';

export type FieldProps = Omit<InputProps, 'invalid'> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Field({
  label,
  hint,
  error,
  id,
  className,
  'aria-describedby': describedBy,
  ...props
}: FieldProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;

  return (
    <div className={cx('flex flex-col gap-2', className)}>
      <label htmlFor={inputId} className="text-sm font-semibold text-ink">
        {label}
      </label>
      <Input
        id={inputId}
        invalid={Boolean(error)}
        aria-describedby={cx(describedBy, error && errorId, hint && hintId) || undefined}
        {...props}
      />
      {error && (
        <span id={errorId} className="text-[13px] font-semibold text-error">
          {error}
        </span>
      )}
      {hint && (
        <span id={hintId} className="text-[13px] text-muted">
          {hint}
        </span>
      )}
    </div>
  );
}
