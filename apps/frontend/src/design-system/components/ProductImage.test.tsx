import { fireEvent, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { ProductImage } from './ProductImage';

const src = '/images/products/weekender-bag.webp';

describe('ProductImage', () => {
  it('shows the photo named by the product, lazily by default', async () => {
    const { container } = render(<ProductImage src={src} alt="Canvas weekender bag" />);
    const image = screen.getByRole('img', { name: 'Canvas weekender bag' });
    expect(image).toHaveAttribute('src', src);
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('width', '800');
    expect(image).toHaveAttribute('height', '600');
    expect(image).toHaveClass('rounded-photo', 'aspect-[4/3]');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('loads with high priority and no lazy loading when it is the main image', () => {
    render(<ProductImage src={src} alt="Canvas weekender bag" priority />);
    const image = screen.getByRole('img', { name: 'Canvas weekender bag' });
    expect(image).toHaveAttribute('fetchpriority', 'high');
    expect(image).not.toHaveAttribute('loading');
  });

  it('falls back to a placeholder with the same name when the photo fails', async () => {
    const { container, rerender } = render(<ProductImage src={src} alt="Canvas weekender bag" />);
    fireEvent.error(screen.getByRole('img'));
    const tile = screen.getByRole('img', { name: 'Canvas weekender bag' });
    expect(tile.tagName).toBe('DIV');
    expect(tile).toHaveClass('bg-canvas', 'aspect-[4/3]');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(await axe(container)).toHaveNoViolations();

    rerender(<ProductImage src="/images/products/other.webp" alt="Other" />);
    expect(screen.getByRole('img', { name: 'Other' }).tagName).toBe('IMG');
  });

  it('uses the surface tone when asked, for images placed on the canvas', () => {
    render(<ProductImage src={src} alt="Canvas weekender bag" tone="surface" />);
    fireEvent.error(screen.getByRole('img'));
    const tile = screen.getByRole('img', { name: 'Canvas weekender bag' });
    expect(tile).toHaveClass('bg-surface');
    expect(tile).not.toHaveClass('bg-canvas');
  });
});
