import { act, render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { Skeleton } from './Skeleton';
import { Spinner } from './Spinner';

describe('Skeleton', () => {
  it('renders the given dimensions hidden from assistive technology', async () => {
    const { container } = render(<Skeleton width={120} height="2rem" shape="photo" />);
    const skeleton = screen.getByTestId('skeleton');
    expect(skeleton).toHaveAttribute('aria-hidden', 'true');
    expect(skeleton).toHaveStyle({ width: '120px', height: '2rem' });
    expect(skeleton).toHaveClass('rounded-photo');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('defaults to full width and the input radius', () => {
    render(<Skeleton height={16} />);
    const skeleton = screen.getByTestId('skeleton');
    expect(skeleton).toHaveStyle({ width: '100%' });
    expect(skeleton).toHaveClass('rounded-input');
  });
});

describe('Spinner', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('never renders when unmounted within 300 ms', () => {
    const { unmount } = render(<Spinner />);
    act(() => jest.advanceTimersByTime(299));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    unmount();
  });

  it('renders as a labelled status after 300 ms', async () => {
    const { container } = render(<Spinner label="Checking your payment" />);
    act(() => jest.advanceTimersByTime(300));
    expect(screen.getByRole('status', { name: 'Checking your payment' })).toBeInTheDocument();
    jest.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
  });
});
