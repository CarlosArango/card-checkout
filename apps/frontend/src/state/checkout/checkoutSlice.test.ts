import {
  checkoutReducer,
  detailSaved,
  initialCheckout,
  installmentsChanged,
  opened,
  submitted,
} from './checkoutSlice';

const details = { ...initialCheckout.details, email: 'ana@example.com', city: 'Bogotá' };
const done = { productId: 'p1', brand: 'VISA', last4: '4242' } as const;
const state = { details, installments: 3, submitted: done };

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
    expect(next).toEqual({ details, installments: 1, submitted: done });
  });

  it('keeps the submission for the same product and discards it for another one', () => {
    expect(checkoutReducer(state, opened('p1'))).toEqual(state);
    expect(checkoutReducer(state, opened('p2'))).toEqual({ ...state, submitted: null });
  });
});
