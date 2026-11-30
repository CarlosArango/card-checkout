export const LOW_STOCK = 5;

export type StockLabel = { kind: 'available' | 'low' | 'sold-out'; text: string };

export function stockLabel(stock: number): StockLabel {
  if (stock <= 0) return { kind: 'sold-out', text: 'Sold out' };
  if (stock <= LOW_STOCK) return { kind: 'low', text: `Only ${stock} left` };
  return { kind: 'available', text: `${stock} available` };
}
