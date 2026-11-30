import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { IconButton } from './IconButton';
import { CloseIcon, HeartIcon } from '../icons';

describe('IconButton', () => {
  it('is a button named by its label with a hidden icon', async () => {
    const onClick = jest.fn();
    const { container } = render(
      <IconButton label="Close" icon={<CloseIcon />} onClick={onClick} />,
    );
    const button = screen.getByRole('button', { name: 'Close' });
    expect(button).toHaveClass('size-11', 'rounded-full', 'shadow-float');
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has a quiet variant', () => {
    render(<IconButton label="Save" variant="quiet" icon={<HeartIcon />} />);
    expect(screen.getByRole('button', { name: 'Save' })).toHaveClass('bg-canvas');
  });

  it('has no axe violations', async () => {
    const { container } = render(
      <>
        <IconButton label="Close" icon={<CloseIcon />} />
        <IconButton label="Save" variant="quiet" icon={<HeartIcon />} />
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});
