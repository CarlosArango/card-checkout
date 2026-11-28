import { screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { headphones, money, pourOver, products, weekender } from '../../test/fixtures';
import { fail, mockApi, ok } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

describe('store page', () => {
  afterEach(() => jest.restoreAllMocks());

  it('lists every product as a card linking to its page', async () => {
    mockApi({ '/products': ok(products) });
    const { container } = renderApp('/');
    expect(await screen.findByRole('link', { name: headphones.name })).toHaveAttribute(
      'href',
      `/products/${headphones.id}`,
    );
    expect(screen.getByRole('link', { name: pourOver.name })).toHaveAttribute(
      'href',
      `/products/${pourOver.id}`,
    );
    expect(screen.getByRole('link', { name: weekender.name })).toHaveAttribute(
      'href',
      `/products/${weekender.id}`,
    );
    expect(screen.getByRole('heading', { level: 1, name: 'Shop' })).toBeInTheDocument();
    expect(screen.getByText(money('$ 349.900'))).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();
  });

  it('labels low, sold-out and plentiful stock', async () => {
    mockApi({ '/products': ok(products) });
    renderApp('/');
    const card = async (name: string) => within(await screen.findByRole('link', { name }));
    expect((await card(headphones.name)).getByText('Only 5 left')).toHaveClass('bg-butter');
    expect((await card(weekender.name)).getByText('Sold out')).toBeInTheDocument();
    const plenty = await card(pourOver.name);
    expect(plenty.queryByText(/left|Sold out/)).not.toBeInTheDocument();
  });

  it('lays the cards out in one, two and three columns', async () => {
    mockApi({ '/products': ok(products) });
    renderApp('/');
    await screen.findByRole('link', { name: headphones.name });
    expect(screen.getByRole('list')).toHaveClass('grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3');
  });

  it('shows skeleton cards and no product names while loading', async () => {
    mockApi({ '/products': ok(products) });
    renderApp('/');
    expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
    expect(screen.queryByText(headphones.name)).not.toBeInTheDocument();
    await screen.findByRole('link', { name: headphones.name });
  });

  it('says there are no products yet for an empty list', async () => {
    mockApi({ '/products': ok([]) });
    renderApp('/');
    expect(await screen.findByText('There are no products yet.')).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('offers a retry after a network failure, and shows the products once it works', async () => {
    mockApi({ '/products': ['network-error', ok(products)] });
    const { user, container } = renderApp('/');
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("We couldn't load the products");
    expect(alert).toHaveTextContent('Check your connection');
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByRole('link', { name: headphones.name })).toBeInTheDocument();
  });

  it('explains a server failure differently', async () => {
    mockApi({ '/products': fail(500) });
    renderApp('/');
    expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong on our side');
  });
});
