import type { CardBrand } from '@card-checkout/contracts';
import { isUuid } from '../../../domain/uuid';
import { initialCheckout, INSTALLMENTS } from '../../../state/checkout/checkoutSlice';
import type {
  CheckoutDetails,
  CheckoutState,
  PaymentAttempt,
  SubmittedCheckout,
} from '../../../state/checkout/types';

/** The version in the key changes with the shape, so older entries are removed. */
export const CHECKOUT_KEY = 'card-checkout:checkout:v2';
const OLD_KEYS = ['card-checkout:checkout:v1'];

const BRANDS: readonly CardBrand[] = ['VISA', 'MASTERCARD', 'AMEX', 'DINERS', 'OTHER'];
const FIELDS = Object.keys(initialCheckout.details) as Array<keyof CheckoutDetails>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const isDetails = (value: unknown): value is CheckoutDetails =>
  isRecord(value) && FIELDS.every((field) => typeof value[field] === 'string');

const isSubmitted = (value: unknown): value is SubmittedCheckout | null =>
  value === null ||
  (isRecord(value) &&
    typeof value.productId === 'string' &&
    BRANDS.includes(value.brand as CardBrand) &&
    typeof value.last4 === 'string' &&
    /^\d{4}$/.test(value.last4));

const isAttempt = (value: unknown): value is PaymentAttempt | null =>
  value === null ||
  (isRecord(value) && typeof value.productId === 'string' && isUuid(value.idempotencyKey));

const isCheckout = (value: unknown): value is CheckoutState =>
  isRecord(value) &&
  isDetails(value.details) &&
  INSTALLMENTS.includes(value.installments as number) &&
  isSubmitted(value.submitted) &&
  isAttempt(value.attempt) &&
  (value.transactionId === null || isUuid(value.transactionId));

export function loadCheckout(): CheckoutState | undefined {
  try {
    OLD_KEYS.forEach((key) => localStorage.removeItem(key));
    const value: unknown = JSON.parse(localStorage.getItem(CHECKOUT_KEY) ?? 'null');
    return isCheckout(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

export function saveCheckout(state: CheckoutState): void {
  try {
    localStorage.setItem(CHECKOUT_KEY, JSON.stringify(state));
  } catch {
    // Without storage the checkout still works; it just doesn't survive a refresh.
  }
}
