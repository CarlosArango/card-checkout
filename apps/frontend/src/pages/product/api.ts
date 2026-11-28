import type { ProductDetailResponse } from '@card-checkout/contracts';
import { baseApi } from '../../infrastructure/api/baseApi';

const productApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    getProduct: build.query<ProductDetailResponse, string>({
      query: (id) => `/products/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: 'Product', id }],
    }),
  }),
});

export const { useGetProductQuery } = productApi;
