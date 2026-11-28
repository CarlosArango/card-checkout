import type { CardBrand } from '@card-checkout/contracts';
import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { Alert } from './Alert';
import { Badge } from './Badge';
import { CardBrandLogo } from './CardBrandLogo';
import { Price } from './Price';

describe('Alert', () => {
  it('renders an error as an alert', () => {
    render(
      <Alert tone="error" title="Payment declined">
        Try another card.
      </Alert>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Payment declined');
  });

  it.each(['info', 'success'] as const)('renders %s as a status', (tone) => {
    render(<Alert tone={tone}>Saved</Alert>);
    expect(screen.getByRole('status')).toHaveTextContent('Saved');
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <>
        <Alert>Fees are shown before paying.</Alert>
        <Alert tone="success" title="Payment approved">
          Your order is on its way.
        </Alert>
        <Alert tone="error" title="Payment declined">
          Try another card.
        </Alert>
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Badge', () => {
  it('renders the stock sticker with a hidden heart, tilted', () => {
    const { container } = render(<Badge variant="stock">Only 3 left</Badge>);
    const badge = screen.getByText('Only 3 left');
    expect(badge).toHaveClass('bg-butter', '-rotate-4', 'rounded-full');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('renders a neutral pill without a heart', async () => {
    const { container } = render(<Badge>New</Badge>);
    expect(screen.getByText('New')).toHaveClass('bg-line');
    expect(container.querySelector('svg')).toBeNull();
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Price', () => {
  it('shows integer cents as Colombian pesos', () => {
    render(<Price cents={34990000} size="lg" />);
    const price = screen.getByText((text) => text.replace(/\s/g, ' ') === '$ 349.900');
    expect(price).toHaveClass('font-bold', 'text-2xl');
  });

  it('defaults to the medium size', async () => {
    const { container } = render(<Price cents={800000} />);
    expect(container.firstChild).toHaveClass('text-xl');
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('CardBrandLogo', () => {
  const names: Array<[CardBrand, string]> = [
    ['VISA', 'Visa'],
    ['MASTERCARD', 'Mastercard'],
    ['AMEX', 'American Express'],
    ['DINERS', 'Diners Club'],
    ['OTHER', 'Card'],
  ];

  it.each(names)('names %s as "%s"', (brand, name) => {
    render(<CardBrandLogo brand={brand} />);
    expect(screen.getByRole('img', { name })).toBeInTheDocument();
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <>
        {names.map(([brand]) => (
          <CardBrandLogo key={brand} brand={brand} />
        ))}
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
