import { stockLabel } from './stock';

describe('stockLabel', () => {
  it.each([
    [0, { kind: 'sold-out', text: 'Sold out' }],
    [1, { kind: 'low', text: 'Only 1 left' }],
    [5, { kind: 'low', text: 'Only 5 left' }],
    [6, null],
    [12, null],
  ])('labels %i units', (stock, label) => {
    expect(stockLabel(stock)).toEqual(label);
  });
});
