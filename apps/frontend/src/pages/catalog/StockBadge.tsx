import { Badge } from '../../design-system';
import { stockLabel } from '../../domain/stock';

export function StockBadge({ stock, className }: { stock: number; className?: string }) {
  const label = stockLabel(stock);
  if (!label) return null;
  return (
    <Badge variant={label.kind === 'low' ? 'stock' : 'neutral'} className={className}>
      {label.text}
    </Badge>
  );
}
