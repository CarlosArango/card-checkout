import type { TransactionResponse } from '@card-checkout/contracts';
import { baseApi } from '../../infrastructure/api/baseApi';

const transactionApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getTransaction: build.query<TransactionResponse, string>({
      query: (id) => `/transactions/${encodeURIComponent(id)}`,
    }),
  }),
});

export const { getTransaction } = transactionApi.endpoints;
