export const LOW_STOCK = 5;

export type StockLabel = { kind: 'low' | 'sold-out'; text: string } | null;

export function stockLabel(stock: number): StockLabel {
  if (stock <= 0) return { kind: 'sold-out', text: 'Sold out' };
  if (stock <= LOW_STOCK) return { kind: 'low', text: `Only ${stock} left` };
  return null;
}
