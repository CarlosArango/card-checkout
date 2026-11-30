export type TransactionStatus = 'PENDING' | 'APPROVED' | 'DECLINED' | 'ERROR';
export type DeliveryStatus = 'PENDING' | 'ASSIGNED' | 'CANCELLED';
export type CardBrand = 'VISA' | 'MASTERCARD' | 'AMEX' | 'DINERS' | 'OTHER';

export type ProductResponse = {
  id: string;
  name: string;
  description: string;
  priceInCents: number;
  stock: number;
  imageUrl: string;
};

export type ProductDetailResponse = ProductResponse & {
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
};

export type CustomerDetails = {
  email: string;
  fullName: string;
  phone: string;
};

export type DeliveryAddress = {
  recipientName: string;
  phone: string;
  address: string;
  city: string;
  region: string;
  postalCode: string;
};

/** The card token only passes through the API to the payment gateway; it is never stored or returned. */
export type CardInput = {
  token: string;
  brand: CardBrand;
  last4: string;
};

/** Body of `POST /transactions`; send a UUID in the `Idempotency-Key` header. */
export type CreateTransactionRequest = {
  productId: string;
  quantity: number;
  customer: CustomerDetails;
  delivery: DeliveryAddress;
  card: CardInput;
  acceptanceToken: string;
  personalDataAuthToken: string;
  installments: number;
};

export type AcceptanceDocumentResponse = { token: string; url: string };

/** The documents a customer accepts before paying; their tokens go in `POST /transactions`. */
export type AcceptanceResponse = {
  terms: AcceptanceDocumentResponse;
  personalData: AcceptanceDocumentResponse;
};

/** The gateway's public key, as PEM, with which the browser encrypts a card. */
export type TokenizationKeyResponse = { publicKey: string };

export type TransactionResponse = {
  id: string;
  reference: string;
  status: TransactionStatus;
  productId: string;
  customerId: string;
  deliveryId: string;
  quantity: number;
  amountInCents: number;
  baseFeeInCents: number;
  deliveryFeeInCents: number;
  totalInCents: number;
  cardBrand: string;
  cardLast4: string;
};

export type CustomerResponse = CustomerDetails & { id: string };

export type DeliveryResponse = DeliveryAddress & {
  id: string;
  transactionId: string;
  customerId: string;
  status: DeliveryStatus;
};

export type ErrorResponse = {
  statusCode: number;
  error: string;
  message: string | string[];
  code?: string;
};
