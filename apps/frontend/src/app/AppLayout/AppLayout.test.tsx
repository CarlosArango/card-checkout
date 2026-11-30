import { screen } from '@testing-library/react';
import { axe } from 'jest-axe';
import { mockApi, ok } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

describe('app shell', () => {
  afterEach(() => jest.restoreAllMocks());

  it('shows a not-found page with a link to the store for unknown routes', async () => {
    const { container } = renderApp('/does-not-exist');
    expect(screen.getByRole('heading', { level: 1, name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the store' })).toHaveAttribute('href', '/');
    expect(await axe(container)).toHaveNoViolations();
  });

  it('links the logo to the store', async () => {
    mockApi({ '/products': ok([]) });
    const { user, router } = renderApp('/does-not-exist');
    await user.click(screen.getByRole('link', { name: 'Tiendita, go to the store' }));
    expect(router.state.location.pathname).toBe('/');
    expect(await screen.findByText('There are no products yet.')).toBeInTheDocument();
  });
});
