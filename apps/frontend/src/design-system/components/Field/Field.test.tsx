import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { CardBrandLogo } from '../CardBrandLogo';
import { Field } from './Field';
import { Input } from '../Input';

describe('Field', () => {
  it('ties its label to the input', () => {
    render(<Field label="Email" type="email" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
  });

  it('marks the input invalid and describes it with the error and the hint', () => {
    render(<Field label="Email" error="Enter a valid email" hint="We send the receipt here" />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(expect.stringContaining('Enter a valid email'));
    expect(input).toHaveAccessibleDescription(expect.stringContaining('We send the receipt here'));
    expect(screen.getByText('Enter a valid email')).toBeVisible();
  });

  it('is valid and undescribed without error or hint', () => {
    render(<Field label="City" id="city" />);
    const input = screen.getByLabelText('City');
    expect(input).toHaveAttribute('id', 'city');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).not.toHaveAttribute('aria-describedby');
  });

  it('uses text of at least 16 px', () => {
    render(<Input aria-label="Address" />);
    expect(screen.getByLabelText('Address')).toHaveClass('text-base');
  });

  it('renders trailing content beside the input', () => {
    render(<Field label="Card number" trailing={<CardBrandLogo brand="VISA" />} />);
    expect(screen.getByLabelText('Card number')).toHaveClass('pr-18');
    expect(screen.getByRole('img', { name: 'Visa' })).toBeInTheDocument();
  });

  it('has no axe violations in its main states', async () => {
    const { container } = render(
      <>
        <Field label="Email" />
        <Field label="Phone" hint="10 digits" />
        <Field label="CVC" error="3 digits on the back" />
        <Field label="Card number" trailing={<CardBrandLogo brand="MASTERCARD" />} />
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
