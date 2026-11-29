import type { Middleware } from '@reduxjs/toolkit';
import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { routes } from '../app/routes';
import { makeStore } from '../app/store';
import { tokenizeFake } from '../infrastructure/payment-gateway/fake';
import type { TokenizeCard } from '../infrastructure/payment-gateway/tokenizer';
import { TokenizerContext } from '../infrastructure/payment-gateway/TokenizerContext';

type Options = {
  tokenize?: TokenizeCard;
  middleware?: Middleware[];
  advanceTimers?: (ms: number) => void;
};

/** Renders the whole app (router, store and API) at `url`. */
export function renderApp(
  url = '/',
  { tokenize = tokenizeFake, middleware, advanceTimers }: Options = {},
) {
  const store = makeStore(middleware);
  const router = createMemoryRouter(routes, { initialEntries: [url] });
  const user = userEvent.setup(advanceTimers && { advanceTimers });
  const view = render(
    <Provider store={store}>
      <TokenizerContext value={tokenize}>
        <RouterProvider router={router} />
      </TokenizerContext>
    </Provider>,
  );
  return { ...view, router, store, user };
}
