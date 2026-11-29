import { configureStore, type Middleware } from '@reduxjs/toolkit';
import { baseApi } from '../infrastructure/api/baseApi';
import { loadCheckout, saveCheckout } from '../infrastructure/storage/checkoutStorage';
import { checkoutReducer, initialCheckout } from '../state/checkout/checkoutSlice';

export function makeStore(extraMiddleware: Middleware[] = []) {
  const store = configureStore({
    reducer: { [baseApi.reducerPath]: baseApi.reducer, checkout: checkoutReducer },
    preloadedState: { checkout: loadCheckout() ?? initialCheckout },
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware().concat(baseApi.middleware, ...extraMiddleware),
    devTools: __DEV__,
  });

  let saved = store.getState().checkout;
  store.subscribe(() => {
    const { checkout } = store.getState();
    if (checkout === saved) return;
    saved = checkout;
    saveCheckout(checkout);
  });

  return store;
}

export type AppStore = ReturnType<typeof makeStore>;
export type RootState = ReturnType<AppStore['getState']>;
export type AppDispatch = AppStore['dispatch'];
