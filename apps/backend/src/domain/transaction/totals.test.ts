import { calculateTotals } from './totals';

const fees = { baseFeeInCents: 250000, deliveryFeeInCents: 800000 };

describe('calculateTotals', () => {
  it('adds both fees to the amount of one unit', () => {
    expect(calculateTotals(100000, 1, fees)).toEqual({
      amountInCents: 100000,
      baseFeeInCents: 250000,
      deliveryFeeInCents: 800000,
      totalInCents: 1150000,
    });
  });

  it('multiplies the unit price by the quantity before adding fees', () => {
    expect(calculateTotals(100000, 2, fees)).toMatchObject({
      amountInCents: 200000,
      totalInCents: 1250000,
    });
  });
});
