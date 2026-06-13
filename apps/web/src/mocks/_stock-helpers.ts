import type { StockItem } from '@/types/domain';

export function recomputeStock(items: StockItem[]): StockItem[] {
  return items.map((s) => ({
    ...s,
    margin: s.salePrice > 0 ? (s.salePrice - s.costPrice) / s.salePrice : 0,
    needsReplenishment: s.quantity < s.minQuantity,
  }));
}
