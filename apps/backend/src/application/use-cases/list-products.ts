import type { Product } from '../../domain/product/product';
import type { ProductRepository } from '../../domain/product/product-repository.port';
import type { Result } from '../../shared/result';
import { ok } from '../../shared/result';

export class ListProducts {
  constructor(private readonly products: ProductRepository) {}

  async execute(): Promise<Result<Product[], never>> {
    return ok(await this.products.findAll());
  }
}
