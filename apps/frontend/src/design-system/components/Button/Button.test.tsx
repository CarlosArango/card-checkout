import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { Button } from './Button';

describe('Button', () => {
  it('calls its handler when clicked', async () => {
    const onClick = jest.fn();
    render(<Button onClick={onClick}>Pay with credit card</Button>);
    await userEvent.click(screen.getByRole('button', { name: 'Pay with credit card' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('ignores clicks and sets aria-busy while loading', async () => {
    const onClick = jest.fn();
    render(
      <Button loading onClick={onClick}>
        Pay with credit card
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Pay with credit card' });
    expect(button).toHaveAttribute('aria-busy', 'true');
    await userEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it('shows the disabled reason and links it to the button', () => {
    render(
      <Button disabled disabledReason="Out of stock">
        Pay with credit card
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Pay with credit card' });
    expect(button).toBeDisabled();
    expect(screen.getByText('Out of stock')).toBeVisible();
    expect(button).toHaveAccessibleDescription('Out of stock');
  });

  it('defaults to type button and the primary variant', () => {
    render(<Button>Go</Button>);
    const button = screen.getByRole('button', { name: 'Go' });
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveClass('bg-primary', 'rounded-full', 'focus-visible:outline-2');
  });

  it('renders the secondary variant full width', () => {
    render(
      <Button variant="secondary" fullWidth>
        Back
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Back' })).toHaveClass('border-ink', 'w-full');
  });

  it('has no axe violations in its main states', async () => {
    const { container } = render(
      <>
        <Button>Pay</Button>
        <Button variant="secondary">Back</Button>
        <Button loading>Paying</Button>
        <Button disabled disabledReason="Out of stock">
          Pay
        </Button>
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
