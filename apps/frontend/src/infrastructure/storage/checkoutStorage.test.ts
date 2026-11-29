import { makeStore } from '../../app/store';
import { detailSaved, initialCheckout, opened } from '../../state/checkout/checkoutSlice';
import { baseApi } from '../api/baseApi';
import { CHECKOUT_KEY, loadCheckout, saveCheckout } from './checkoutStorage';

const saved = {
  details: { ...initialCheckout.details, email: 'ana@example.com' },
  installments: 3,
  submitted: { productId: 'p1', brand: 'VISA' as const, last4: '4242' },
};

afterEach(() => jest.restoreAllMocks());

describe('checkout storage', () => {
  it('reads back what it wrote', () => {
    saveCheckout(saved);
    expect(loadCheckout()).toEqual(saved);
    saveCheckout(initialCheckout);
    expect(loadCheckout()).toEqual(initialCheckout);
  });

  it('is empty at first, and ignores other versions', () => {
    localStorage.setItem('card-checkout:checkout:v0', JSON.stringify(saved));
    expect(loadCheckout()).toBeUndefined();
  });

  it.each([
    ['text that is not JSON', '{'],
    ['a number', '1'],
    ['missing details', JSON.stringify({ ...saved, details: undefined })],
    ['a missing field', JSON.stringify({ ...saved, details: { email: 'ana@example.com' } })],
    ['a wrong type', JSON.stringify({ ...saved, details: { ...saved.details, city: 1 } })],
    ['unknown installments', JSON.stringify({ ...saved, installments: 5 })],
    [
      'an unknown brand',
      JSON.stringify({ ...saved, submitted: { ...saved.submitted, brand: 'X' } }),
    ],
    [
      'a wrong last4',
      JSON.stringify({ ...saved, submitted: { ...saved.submitted, last4: '424' } }),
    ],
    ['no submitted field', JSON.stringify({ ...saved, submitted: undefined })],
  ])('discards %s', (_name, text) => {
    localStorage.setItem(CHECKOUT_KEY, text);
    expect(loadCheckout()).toBeUndefined();
  });

  it('keeps working when storage throws', () => {
    const denied = () => {
      throw new DOMException('denied', 'SecurityError');
    };
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(denied);
    const store = makeStore();
    store.dispatch(detailSaved({ field: 'city', value: 'Cali' }));
    expect(store.getState().checkout.details.city).toBe('Cali');
  });
});

describe('store persistence', () => {
  it('starts from the saved checkout', () => {
    saveCheckout(saved);
    expect(makeStore().getState().checkout).toEqual(saved);
  });

  it('writes only when the checkout changes', () => {
    const store = makeStore();
    const write = jest.spyOn(Storage.prototype, 'setItem');
    store.dispatch(baseApi.util.resetApiState());
    store.dispatch(opened('p1'));
    expect(write).not.toHaveBeenCalled();
    store.dispatch(detailSaved({ field: 'city', value: 'Cali' }));
    expect(write).toHaveBeenCalledTimes(1);
    expect(loadCheckout()?.details.city).toBe('Cali');
  });
});
