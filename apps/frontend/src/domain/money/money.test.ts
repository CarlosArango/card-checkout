import { formatCop } from './money';

const normalize = (text: string) => text.replace(/\s/g, ' ');

describe('formatCop', () => {
  it('formats integer cents as Colombian pesos without decimals', () => {
    expect(normalize(formatCop(1150000))).toBe('$ 11.500');
  });

  it('rounds cents to whole pesos', () => {
    expect(normalize(formatCop(34990050))).toBe('$ 349.901');
  });

  it('formats zero', () => {
    expect(normalize(formatCop(0))).toBe('$ 0');
  });
});
