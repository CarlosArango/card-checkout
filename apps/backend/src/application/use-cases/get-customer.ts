import type { Customer } from '../../domain/customer/customer';
import type { CustomerRepository } from '../../domain/customer/customer-repository.port';
import type { CustomerNotFound } from '../../shared/errors';
import { customerNotFound } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, ok } from '../../shared/result';

export class GetCustomer {
  constructor(private readonly customers: CustomerRepository) {}

  async execute(id: string): Promise<Result<Customer, CustomerNotFound>> {
    const customer = await this.customers.findById(id);
    return customer ? ok(customer) : err(customerNotFound(id));
  }
}
