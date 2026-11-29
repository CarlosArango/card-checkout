import type {
  AcceptanceResponse,
  ProductDetailResponse,
  ProductResponse,
  TransactionResponse,
} from '@card-checkout/contracts';

export const headphones: ProductResponse = {
  id: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f01',
  name: 'Wireless noise-cancelling headphones',
  description: 'Over-ear headphones with active noise cancelling and 30 hours of battery.',
  priceInCents: 34990000,
  stock: 5,
  imageUrl: '/images/products/wireless-headphones.webp',
};

export const pourOver: ProductResponse = {
  id: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f02',
  name: 'Ceramic pour-over coffee set',
  description: 'Hand-glazed dripper, carafe and two cups for slow morning coffee.',
  priceInCents: 14990000,
  stock: 12,
  imageUrl: '/images/products/pour-over-set.webp',
};

export const weekender: ProductResponse = {
  id: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f03',
  name: 'Canvas weekender bag',
  description: 'Water-resistant canvas bag with leather handles, sized for two nights away.',
  priceInCents: 8990000,
  stock: 0,
  imageUrl: '/images/products/weekender-bag.webp',
};

export const products = [headphones, pourOver, weekender];

export const detail = (product: ProductResponse): ProductDetailResponse => ({
  ...product,
  baseFeeInCents: 250000,
  deliveryFeeInCents: 800000,
  // Not the sum of the others, so a test notices if the browser adds them.
  totalInCents: product.priceInCents + 1050100,
});

export const acceptance: AcceptanceResponse = {
  terms: { token: 'acc_test', url: 'https://example.com/terms' },
  personalData: { token: 'auth_test', url: 'https://example.com/personal-data' },
};

export const transaction: TransactionResponse = {
  id: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f98',
  reference: 'CC-TEST-1',
  status: 'PENDING',
  productId: headphones.id,
  customerId: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f97',
  deliveryId: '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f96',
  quantity: 1,
  amountInCents: headphones.priceInCents,
  baseFeeInCents: 250000,
  deliveryFeeInCents: 800000,
  totalInCents: headphones.priceInCents + 1050100,
  cardBrand: 'VISA',
  cardLast4: '4242',
};

/** Normalizes the non-breaking space `Intl` puts in currency text. */
export const money = (text: string) => (content: string) => content.replace(/\s/g, ' ') === text;
