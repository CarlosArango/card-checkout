import type { DataSource, Repository } from 'typeorm';
import type { Product } from '../../../domain/product/product';
import type { ProductRepository } from '../../../domain/product/product-repository.port';
import { findByUuid } from './find-by-uuid';
import { productSchema } from './schemas';

export class TypeOrmProductRepository implements ProductRepository {
  private readonly products: Repository<Product>;

  constructor(dataSource: DataSource) {
    this.products = dataSource.getRepository(productSchema);
  }

  findAll(): Promise<Product[]> {
    return this.products.find({ order: { name: 'ASC' } });
  }

  findById(id: string): Promise<Product | null> {
    return findByUuid(this.products, id);
  }
}
