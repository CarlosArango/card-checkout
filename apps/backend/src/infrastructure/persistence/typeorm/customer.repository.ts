import type { DataSource, Repository } from 'typeorm';
import type { Customer } from '../../../domain/customer/customer';
import type { CustomerRepository } from '../../../domain/customer/customer-repository.port';
import { findByUuid } from './find-by-uuid';
import { customerSchema } from './schemas';

export class TypeOrmCustomerRepository implements CustomerRepository {
  private readonly customers: Repository<Customer>;

  constructor(dataSource: DataSource) {
    this.customers = dataSource.getRepository(customerSchema);
  }

  findById(id: string): Promise<Customer | null> {
    return findByUuid(this.customers, id);
  }
}
