import { cx } from '../cx';
import { useDelayedFlag } from '../hooks/useDelayedFlag';

const dotDelays = ['', '[animation-delay:150ms]', '[animation-delay:300ms]'];

export function LoadingDots({ className }: { className?: string }) {
  return (
    <span aria-hidden="true" className={cx('inline-flex items-center gap-1', className)}>
      {dotDelays.map((delay) => (
        <span
          key={delay}
          className={cx('size-1.5 rounded-full bg-current motion-safe:animate-bounce-dot', delay)}
        />
      ))}
    </span>
  );
}

type SpinnerProps = { label?: string; delayMs?: number; className?: string };

export function Spinner({ label = 'Loading', delayMs = 300, className }: SpinnerProps) {
  const visible = useDelayedFlag(true, delayMs);
  if (!visible) return null;
  return (
    <span role="status" aria-label={label} className={cx('inline-flex text-ink', className)}>
      <LoadingDots className="gap-1.5 [&>span]:size-2" />
    </span>
  );
}
