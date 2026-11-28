import { cx } from '../cx';

const shapes = {
  input: 'rounded-input',
  photo: 'rounded-photo',
  card: 'rounded-card',
  pill: 'rounded-full',
} as const;

type SkeletonProps = {
  width?: number | string;
  height: number | string;
  shape?: keyof typeof shapes;
  className?: string;
};

export function Skeleton({ width = '100%', height, shape = 'input', className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-testid="skeleton"
      className={cx('bg-line motion-safe:animate-pulse-soft', shapes[shape], className)}
      style={{ width, height }}
    />
  );
}
