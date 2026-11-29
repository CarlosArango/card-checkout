import type { ProductDetailResponse } from '@card-checkout/contracts';
import { useOutletContext } from 'react-router';

/** Passed by the product page to the checkout over it. */
export type ProductOutletContext = { product: ProductDetailResponse };

/** Passed by the checkout flow to its pages. The token exists only in this memory. */
export type CheckoutOutletContext = ProductOutletContext & {
  cardToken: string | null;
  setCardToken: (token: string | null) => void;
};

export const useProductOutlet = () => useOutletContext<ProductOutletContext>();
export const useCheckoutOutlet = () => useOutletContext<CheckoutOutletContext>();
