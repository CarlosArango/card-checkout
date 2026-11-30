import {
  checkoutReducer,
  detailSaved,
  initialCheckout,
  installmentsChanged,
  opened,
  paymentRecorded,
  paymentRefused,
  paymentStarted,
  purchaseCompleted,
  submitted,
} from './checkoutSlice';

const details = { ...initialCheckout.details, email: 'ana@example.com', city: 'Bogotá' };
const done = { productId: 'p1', brand: 'VISA', last4: '4242' } as const;
const attempt = { productId: 'p1', idempotencyKey: 'k1' };
const state = { details, installments: 3, submitted: done, attempt, transactionId: 't1' };

describe('checkoutSlice', () => {
  it('saves one field', () => {
    const next = checkoutReducer(initialCheckout, detailSaved({ field: 'city', value: 'Cali' }));
    expect(next.details).toEqual({ ...initialCheckout.details, city: 'Cali' });
  });

  it('saves the installments', () => {
    expect(checkoutReducer(initialCheckout, installmentsChanged(12)).installments).toBe(12);
  });

  it('saves the normalized details with the submitted card summary', () => {
    const next = checkoutReducer(initialCheckout, submitted({ details, submitted: done }));
    expect(next).toEqual({ ...initialCheckout, details, submitted: done });
  });

  it('keeps the submission for the same product and discards it for another one', () => {
    expect(checkoutReducer(state, opened('p1'))).toEqual(state);
    expect(checkoutReducer(state, opened('p2'))).toEqual({ ...state, submitted: null });
  });

  it('saves the attempt, and replaces it with the transaction once recorded', () => {
    const started = checkoutReducer(initialCheckout, paymentStarted(attempt));
    expect(started.attempt).toEqual(attempt);
    expect(checkoutReducer(started, paymentRecorded('t2'))).toEqual({
      ...initialCheckout,
      transactionId: 't2',
    });
  });

  it('forgets only the attempt when the payment is refused', () => {
    expect(checkoutReducer(state, paymentRefused())).toEqual({ ...state, attempt: null });
  });

  it('clears everything but an unanswered attempt when its purchase completes', () => {
    expect(checkoutReducer(state, purchaseCompleted('t1'))).toEqual({
      ...initialCheckout,
      attempt,
    });
    expect(checkoutReducer(state, purchaseCompleted('t2'))).toEqual(state);
  });
});
