import { type ComponentPropsWithRef, useId } from 'react';
import { cx } from '../../cx';
import { focusRing } from '../styles';

type CheckboxProps = Omit<ComponentPropsWithRef<'input'>, 'type' | 'onChange'> & {
  onChange: (checked: boolean) => void;
};

/** `children` is the label, and may contain links. */
export function Checkbox({ onChange, children, className, id, ...props }: CheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  return (
    <div className={cx('flex items-center gap-3', className)}>
      <input
        id={inputId}
        type="checkbox"
        onChange={(event) => onChange(event.target.checked)}
        className={cx('m-0 size-5 shrink-0 rounded accent-ink', focusRing)}
        {...props}
      />
      <label htmlFor={inputId} className="flex min-h-11 flex-1 items-center text-[15px] text-ink">
        <span>{children}</span>
      </label>
    </div>
  );
}
