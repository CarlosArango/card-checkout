import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { CheckoutDetails, CheckoutState, SubmittedCheckout } from './types';

export const INSTALLMENTS: readonly number[] = [1, 2, 3, 6, 12, 24, 36];

export const initialCheckout: CheckoutState = {
  details: {
    email: '',
    fullName: '',
    phone: '',
    address: '',
    city: '',
    region: '',
    postalCode: '',
  },
  installments: 1,
  submitted: null,
};

// Card number, CVC, expiry, holder and token must never be part of these payloads.
const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: initialCheckout,
  reducers: {
    opened(state, { payload: productId }: PayloadAction<string>) {
      if (state.submitted && state.submitted.productId !== productId) state.submitted = null;
    },
    detailSaved(
      state,
      { payload }: PayloadAction<{ field: keyof CheckoutDetails; value: string }>,
    ) {
      state.details[payload.field] = payload.value;
    },
    installmentsChanged(state, { payload }: PayloadAction<number>) {
      state.installments = payload;
    },
    submitted(
      state,
      { payload }: PayloadAction<{ details: CheckoutDetails; submitted: SubmittedCheckout }>,
    ) {
      state.details = payload.details;
      state.submitted = payload.submitted;
    },
  },
});

export const { opened, detailSaved, installmentsChanged, submitted } = checkoutSlice.actions;
export const checkoutReducer = checkoutSlice.reducer;

type WithCheckout = { checkout: CheckoutState };
export const selectCheckout = (state: WithCheckout): CheckoutState => state.checkout;
