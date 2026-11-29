import type { RouteObject } from 'react-router';
import { CatalogPage } from '../pages/catalog/CatalogPage';
import { CheckoutFlow } from '../pages/checkout/CheckoutFlow';
import { CheckoutPage } from '../pages/checkout/CheckoutPage';
import { SummaryPage } from '../pages/checkout/SummaryPage';
import { NotFoundPage } from '../pages/not-found/NotFoundPage';
import { ProductPage } from '../pages/product/ProductPage';
import { TransactionStatusPage } from '../pages/transaction-status/TransactionStatusPage';
import { AppLayout } from './AppLayout';

export const routes: RouteObject[] = [
  {
    element: <AppLayout />,
    children: [
      { index: true, element: <CatalogPage /> },
      {
        path: 'products/:productId',
        element: <ProductPage />,
        children: [
          {
            path: 'checkout',
            element: <CheckoutFlow />,
            children: [
              { index: true, element: <CheckoutPage /> },
              { path: 'summary', element: <SummaryPage /> },
            ],
          },
        ],
      },
      { path: 'transactions/:id', element: <TransactionStatusPage /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
];
