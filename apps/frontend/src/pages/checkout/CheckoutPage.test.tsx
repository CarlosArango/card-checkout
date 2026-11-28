import { screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { detail, headphones } from '../../test/fixtures';
import { mockApi, ok } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

const productPath = `/products/${headphones.id}`;

describe('checkout over the product', () => {
  beforeEach(() => mockApi({ [productPath]: ok(detail(headphones)) }));
  afterEach(() => jest.restoreAllMocks());

  it('opens from Pay with card and closes back to the product with focus on the button', async () => {
    const { user, router } = renderApp(productPath);
    const pay = await screen.findByRole('button', { name: 'Pay with card' });
    await user.click(pay);

    expect(router.state.location.pathname).toBe(`${productPath}/checkout`);
    expect(screen.getByRole('dialog', { name: 'Card and delivery' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(router.state.location.pathname).toBe(productPath);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay with card' })).toHaveFocus();
  });

  it('shows the product with the dialog open when the checkout URL is opened directly', async () => {
    renderApp(`${productPath}/checkout`);
    const dialog = await screen.findByRole('dialog', { name: 'Card and delivery' });
    expect(
      screen.getByRole('heading', { level: 1, name: headphones.name, hidden: true }),
    ).toBeInTheDocument();
    expect(await axe(dialog)).toHaveNoViolations();
  });
});
