import type { Delivery } from '../../domain/delivery/delivery';
import type { DeliveryRepository } from '../../domain/delivery/delivery-repository.port';
import type { DeliveryNotFound } from '../../shared/errors';
import { deliveryNotFound } from '../../shared/errors';
import type { Result } from '../../shared/result';
import { err, ok } from '../../shared/result';

export class GetDelivery {
  constructor(private readonly deliveries: DeliveryRepository) {}

  async execute(id: string): Promise<Result<Delivery, DeliveryNotFound>> {
    const delivery = await this.deliveries.findById(id);
    return delivery ? ok(delivery) : err(deliveryNotFound(id));
  }
}
