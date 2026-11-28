export type DeliveryStatus = 'PENDING' | 'ASSIGNED' | 'CANCELLED';

export type DeliveryAddress = {
  readonly recipientName: string;
  readonly phone: string;
  readonly address: string;
  readonly city: string;
  readonly region: string;
  readonly postalCode: string;
};

export type Delivery = DeliveryAddress & {
  readonly id: string;
  readonly transactionId: string;
  readonly customerId: string;
  readonly status: DeliveryStatus;
};
