/** API base URL, from `VITE_API_URL` at build time. */
declare const __API_URL__: string;
/** True only in the Vite dev server. */
declare const __DEV__: boolean;
/** Payment gateway mode, from the `VITE_PAYMENT_*` variables at build time. */
declare const __PAYMENT__: import('./infrastructure/payment-gateway/paymentConfig').PaymentConfig;
