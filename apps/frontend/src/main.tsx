import '@fontsource-variable/figtree';
import './design-system/tokens/tokens.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { routes } from './app/routes';
import { makeStore } from './app/store';

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root element');

const store = makeStore();
const router = createBrowserRouter(routes);

createRoot(root).render(
  <StrictMode>
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>
  </StrictMode>,
);
