import { act, screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { detail, headphones, money, pourOver, weekender } from '../../test/fixtures';
import { fail, mockApi, ok } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

const path = (id: string) => `/products/${id}`;

describe('product page', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows the product, its price, stock and delivery fee', async () => {
    mockApi({ [path(headphones.id)]: ok(detail(headphones)) });
    const { container } = renderApp(path(headphones.id));
    expect(
      await screen.findByRole('heading', { level: 1, name: headphones.name }),
    ).toBeInTheDocument();
    expect(screen.getByText(headphones.description)).toBeInTheDocument();
    expect(screen.getByText(money('$ 349.900'))).toBeInTheDocument();
    expect(screen.getByText(/Delivered to your door/)).toHaveTextContent(/\$\s8\.000/);
    expect(screen.getByText('Fees shown before paying')).toBeInTheDocument();
    expect(screen.getByText('Only 5 left')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: headphones.name })).toHaveAttribute(
      'fetchpriority',
      'high',
    );
    expect(screen.getByRole('button', { name: 'Pay with credit card' })).toBeEnabled();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('fixes the price and button to the bottom on phones and uses two columns from lg', async () => {
    mockApi({ [path(headphones.id)]: ok(detail(headphones)) });
    renderApp(path(headphones.id));
    await screen.findByRole('heading', { level: 1 });
    expect(screen.getByTestId('buy-bar')).toHaveClass(
      'fixed',
      'bottom-0',
      'pb-[max(1.875rem,env(safe-area-inset-bottom))]',
      'lg:static',
    );
    expect(screen.getByRole('article')).toHaveClass('pb-40', 'lg:grid-cols-2');
  });

  it('requests the product again every time the page opens', async () => {
    const fetchMock = mockApi({
      [path(pourOver.id)]: [ok(detail(pourOver)), ok(detail({ ...pourOver, stock: 2 }))],
      '/products': ok([pourOver]),
    });
    const { router } = renderApp(path(pourOver.id));
    await screen.findByRole('heading', { level: 1, name: pourOver.name });
    expect(screen.getByText('12 available')).toHaveClass('bg-line');

    await act(() => router.navigate('/'));
    await screen.findByRole('link', { name: pourOver.name });
    await act(() => router.navigate(path(pourOver.id)));

    expect(await screen.findByText('Only 2 left')).toBeInTheDocument();
    const productCalls = fetchMock.mock.calls.filter(([input]) =>
      (input as Request).url.endsWith(path(pourOver.id)),
    );
    expect(productCalls).toHaveLength(2);
  });

  it('shows a skeleton while loading', async () => {
    mockApi({ [path(headphones.id)]: ok(detail(headphones)) });
    renderApp(path(headphones.id));
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    await screen.findByRole('heading', { level: 1 });
  });

  it.each([
    [404, 'ProductNotFound'],
    [400, 'Bad Request'],
  ])(
    'says the product is not available on %i, with a link back and no retry',
    async (status, code) => {
      mockApi({ [path('missing')]: fail(status, code) });
      const { container } = renderApp(path('missing'));
      expect(
        await screen.findByRole('heading', { level: 1, name: "This product isn't available" }),
      ).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Back to the store' })).toHaveAttribute('href', '/');
      expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    },
  );

  it('offers a retry when the API fails, and shows the product once it works', async () => {
    mockApi({ [path(headphones.id)]: [fail(500), ok(detail(headphones))] });
    const { user } = renderApp(path(headphones.id));
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load this product");
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(
      await screen.findByRole('heading', { level: 1, name: headphones.name }),
    ).toBeInTheDocument();
  });

  it('explains a network failure', async () => {
    mockApi({ [path(headphones.id)]: 'network-error' });
    renderApp(path(headphones.id));
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your connection');
  });

  it('disables Pay with credit card for a sold-out product and says why', async () => {
    mockApi({ [path(weekender.id)]: ok(detail(weekender)) });
    renderApp(path(weekender.id));
    const button = await screen.findByRole('button', { name: 'Pay with credit card' });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription('This product is sold out');
    expect(screen.getByText('Sold out')).toBeInTheDocument();
  });
});
