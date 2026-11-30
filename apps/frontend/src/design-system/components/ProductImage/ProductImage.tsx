import { useState } from 'react';
import { cx } from '../../cx';
import { BagIcon } from '../icons';

type ProductImageProps = {
  src: string;
  alt: string;
  priority?: boolean;
  tone?: 'canvas' | 'surface';
  className?: string;
};

const tones = { canvas: 'bg-canvas', surface: 'bg-surface' };

export function ProductImage({
  src,
  alt,
  priority = false,
  tone = 'canvas',
  className,
}: ProductImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const shape = cx('aspect-[4/3] w-full rounded-photo', tones[tone], className);

  if (failedSrc === src) {
    return (
      <div
        role="img"
        aria-label={alt}
        className={cx(shape, 'flex items-center justify-center text-ink')}
      >
        <BagIcon size={72} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      width={800}
      height={600}
      fetchPriority={priority ? 'high' : undefined}
      loading={priority ? undefined : 'lazy'}
      onError={() => setFailedSrc(src)}
      className={cx(shape, 'object-cover')}
    />
  );
}
