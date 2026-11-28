import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { ChipGroup } from './Chip';

const options = ['1', '3', '6', '12'].map((value) => ({ value, label: value }));

function Installments({
  initial = '1',
  onChange = jest.fn(),
}: {
  initial?: string;
  onChange?: (v: string) => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <ChipGroup
      label="Installments"
      options={options}
      value={value}
      onChange={(next) => {
        onChange(next);
        setValue(next);
      }}
    />
  );
}

const chip = (name: string) => screen.getByRole('radio', { name });

describe('ChipGroup', () => {
  it('is a labelled radio group with only the checked chip in the Tab order', () => {
    render(<Installments />);
    expect(screen.getByRole('radiogroup', { name: 'Installments' })).toBeInTheDocument();
    expect(chip('1')).toHaveAttribute('aria-checked', 'true');
    expect(chip('1')).toHaveAttribute('tabindex', '0');
    expect(chip('3')).toHaveAttribute('aria-checked', 'false');
    expect(chip('3')).toHaveAttribute('tabindex', '-1');
  });

  it('moves the selection with the right arrow', async () => {
    const user = userEvent.setup();
    render(<Installments />);
    await user.tab();
    expect(chip('1')).toHaveFocus();
    await user.keyboard('{ArrowRight}');
    expect(chip('3')).toHaveAttribute('aria-checked', 'true');
    expect(chip('3')).toHaveFocus();
  });

  it('wraps at both ends', async () => {
    const user = userEvent.setup();
    render(<Installments />);
    await user.tab();
    await user.keyboard('{ArrowLeft}');
    expect(chip('12')).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowDown}');
    expect(chip('1')).toHaveAttribute('aria-checked', 'true');
    await user.keyboard('{ArrowUp}');
    expect(chip('12')).toHaveFocus();
  });

  it('ignores other keys', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Installments onChange={onChange} />);
    await user.tab();
    await user.keyboard('a');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('reports the clicked chip as its value', async () => {
    const onChange = jest.fn();
    render(<Installments onChange={onChange} />);
    await userEvent.click(chip('6'));
    expect(onChange).toHaveBeenCalledWith('6');
    expect(chip('6')).toHaveClass('bg-ink', 'text-surface');
  });

  it('puts the first chip in the Tab order when nothing is checked', () => {
    render(<Installments initial="" />);
    expect(chip('1')).toHaveAttribute('tabindex', '0');
    expect(chip('1')).toHaveAttribute('aria-checked', 'false');
  });

  it('has no axe violations', async () => {
    const { container } = render(<Installments />);
    expect(await axe(container)).toHaveNoViolations();
  });
});
