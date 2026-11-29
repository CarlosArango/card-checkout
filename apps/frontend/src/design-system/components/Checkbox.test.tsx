import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { useState } from 'react';
import { Checkbox } from './Checkbox';

function Terms({ onChange }: { onChange: (checked: boolean) => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <Checkbox
      checked={checked}
      onChange={(next) => {
        onChange(next);
        setChecked(next);
      }}
    >
      I accept the <a href="#terms">terms</a>
    </Checkbox>
  );
}

const box = () => screen.getByRole('checkbox', { name: 'I accept the terms' });

describe('Checkbox', () => {
  it('toggles from its label and with Space, and reports the new value', async () => {
    const user = userEvent.setup();
    const onChange = jest.fn();
    render(<Terms onChange={onChange} />);
    await user.click(screen.getByText(/I accept/));
    expect(box()).toBeChecked();
    expect(box()).toHaveFocus();
    await user.keyboard(' ');
    expect(box()).not.toBeChecked();
    expect(onChange.mock.calls).toEqual([[true], [false]]);
  });

  it('keeps its value when a link in the label is pressed', () => {
    const onChange = jest.fn();
    render(<Terms onChange={onChange} />);
    fireEvent.click(screen.getByRole('link', { name: 'terms' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(box()).not.toBeChecked();
  });

  it('has a 44 px target, a focus ring and no axe violations', async () => {
    const { container } = render(<Terms onChange={jest.fn()} />);
    expect(screen.getByText(/I accept/).closest('label')).toHaveClass('min-h-11', 'flex-1');
    expect(box()).toHaveClass('focus-visible:outline-2');
    expect(await axe(container)).toHaveNoViolations();
  });
});
