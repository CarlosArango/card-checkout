import { render, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { Backdrop } from './Backdrop';
import { Spinner } from '../Spinner';

describe('Backdrop', () => {
  it('covers the viewport and makes the page behind it inert', () => {
    const { unmount } = render(
      <>
        <main>Product</main>
        <Backdrop>
          <span>Paying</span>
        </Backdrop>
      </>,
    );
    const layer = screen.getByText('Paying').parentElement;
    expect(layer).toHaveClass('fixed', 'h-dvh', 'pb-[env(safe-area-inset-bottom)]');
    const page = screen.getByText('Product').closest('body > *');
    expect(page).toHaveAttribute('inert');
    unmount();
    expect(page).not.toHaveAttribute('inert');
  });

  it('has no axe violations', async () => {
    render(
      <Backdrop>
        <Spinner delayMs={0} label="Paying" />
      </Backdrop>,
    );
    expect(await axe(document.body)).toHaveNoViolations();
  });
});
