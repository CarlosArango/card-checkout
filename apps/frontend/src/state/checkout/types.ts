import type { CardBrand } from '@card-checkout/contracts';

/** Contact and delivery fields: drafts as typed, normalized once the form is submitted. */
export type CheckoutDetails = {
  email: string;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
};

export type SubmittedCheckout = { productId: string; brand: CardBrand; last4: string };

export type CheckoutState = {
  details: CheckoutDetails;
  installments: number;
  submitted: SubmittedCheckout | null;
};
