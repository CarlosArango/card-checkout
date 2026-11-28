import type { ProductResponse } from '@card-checkout/contracts';
import { baseApi } from '../../infrastructure/api/baseApi';

const catalogApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    listProducts: build.query<ProductResponse[], void>({
      query: () => '/products',
      providesTags: [{ type: 'Product', id: 'LIST' }],
    }),
  }),
});

export const { useListProductsQuery } = catalogApi;
