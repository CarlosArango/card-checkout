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

/** A payment that was sent and not answered yet; its key is reused until it is. */
export type PaymentAttempt = { productId: string; idempotencyKey: string };

export type CheckoutState = {
  details: CheckoutDetails;
  installments: number;
  submitted: SubmittedCheckout | null;
  attempt: PaymentAttempt | null;
  /** Of this browser's last recorded payment. */
  transactionId: string | null;
};
