import type { Product } from '../../domain/product/product';
import type { ProductRepository } from '../../domain/product/product-repository.port';
import type { Fees } from '../../domain/transaction/totals';
import { calculateTotals } from '../../domain/transaction/totals';
import type { ProductNotFound } from '../../shared/errors';
import { productNotFound } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, ok } from '../../shared/result';

export type ProductWithFees = Product & Fees & { readonly totalInCents: number };

export class GetProduct {
  constructor(
    private readonly products: ProductRepository,
    private readonly fees: Fees,
  ) {}

  async execute(id: string): Promise<Result<ProductWithFees, ProductNotFound>> {
    const product = await this.products.findById(id);
    if (!product) return err(productNotFound(id));
    const { totalInCents } = calculateTotals(product.priceInCents, 1, this.fees);
    return ok({ ...product, ...this.fees, totalInCents });
  }
}
