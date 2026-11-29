import type { AcceptanceResponse } from '@card-checkout/contracts';
import { baseApi } from '../../infrastructure/api/baseApi';

const checkoutApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    // The tokens expire, so nothing is kept once the summary closes.
    getAcceptance: build.query<AcceptanceResponse, void>({
      query: () => '/acceptance',
      keepUnusedDataFor: 0,
    }),
  }),
});

export const { useGetAcceptanceQuery } = checkoutApi;
