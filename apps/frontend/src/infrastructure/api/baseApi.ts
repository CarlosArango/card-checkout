import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';

export const baseApi = createApi({
  reducerPath: 'api',
  baseQuery: fetchBaseQuery({ baseUrl: __API_URL__, timeout: 10_000 }),
  tagTypes: ['Product'],
  // So a page opened during another request never starts from the stock it just made stale.
  invalidationBehavior: 'immediately',
  endpoints: () => ({}),
});
