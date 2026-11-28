import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef } from 'react';
import { useFocusTrap } from './useFocusTrap';

function Trap({ active, empty = false }: { active: boolean; empty?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useFocusTrap(ref, active);
  return (
    <div ref={ref} tabIndex={-1} data-testid="trap">
      {!empty && (
        <>
          <button type="button">First</button>
          <button type="button" tabIndex={-1}>
            Skipped
          </button>
          <button type="button">Last</button>
        </>
      )}
    </div>
  );
}

function Harness({ active, empty }: { active: boolean; empty?: boolean }) {
  return (
    <>
      <button type="button">Opener</button>
      <Trap active={active} empty={empty} />
    </>
  );
}

describe('useFocusTrap', () => {
  it('moves focus to the first focusable element', () => {
    render(<Harness active />);
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('wraps Tab from the last element to the first', async () => {
    const user = userEvent.setup();
    render(<Harness active />);
    screen.getByRole('button', { name: 'Last' }).focus();
    await user.tab();
    expect(screen.getByRole('button', { name: 'First' })).toHaveFocus();
  });

  it('wraps Shift+Tab from the first element to the last', async () => {
    const user = userEvent.setup();
    render(<Harness active />);
    await user.tab({ shift: true });
    expect(screen.getByRole('button', { name: 'Last' })).toHaveFocus();
  });

  it('focuses the container when it has nothing focusable and keeps focus there', async () => {
    const user = userEvent.setup();
    render(<Harness active empty />);
    expect(screen.getByTestId('trap')).toHaveFocus();
    await user.tab();
    expect(screen.getByTestId('trap')).toHaveFocus();
  });

  it('restores focus to the previously focused element when it ends', () => {
    const { rerender } = render(<Harness active={false} />);
    const opener = screen.getByRole('button', { name: 'Opener' });
    opener.focus();
    rerender(<Harness active />);
    expect(opener).not.toHaveFocus();
    rerender(<Harness active={false} />);
    expect(opener).toHaveFocus();
  });
});
