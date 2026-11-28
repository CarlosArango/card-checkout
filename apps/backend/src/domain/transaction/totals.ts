export type Fees = {
  readonly baseFeeInCents: number;
  readonly deliveryFeeInCents: number;
};

export type Totals = Fees & {
  readonly amountInCents: number;
  readonly totalInCents: number;
};

export const calculateTotals = (unitPriceInCents: number, quantity: number, fees: Fees): Totals => {
  const amountInCents = unitPriceInCents * quantity;
  return {
    amountInCents,
    baseFeeInCents: fees.baseFeeInCents,
    deliveryFeeInCents: fees.deliveryFeeInCents,
    totalInCents: amountInCents + fees.baseFeeInCents + fees.deliveryFeeInCents,
  };
};
