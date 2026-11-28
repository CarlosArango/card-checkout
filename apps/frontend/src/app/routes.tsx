import type { RouteObject } from 'react-router';
import { CatalogPage } from '../pages/catalog/CatalogPage';
import { CheckoutPage } from '../pages/checkout/CheckoutPage';
import { NotFoundPage } from '../pages/not-found/NotFoundPage';
import { ProductPage } from '../pages/product/ProductPage';
import { AppLayout } from './AppLayout';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <CatalogPage /> },
      {
        path: 'products/:productId',
        element: <ProductPage />,
        children: [{ path: 'checkout', element: <CheckoutPage /> }],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
