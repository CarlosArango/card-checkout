import type { DataSource, Repository } from 'typeorm';
import type { Delivery } from '../../../domain/delivery/delivery';
import type { DeliveryRepository } from '../../../domain/delivery/delivery-repository.port';
import { findByUuid } from './find-by-uuid';
import { deliverySchema } from './schemas';

export class TypeOrmDeliveryRepository implements DeliveryRepository {
  private readonly deliveries: Repository<Delivery>;

  constructor(dataSource: DataSource) {
    this.deliveries = dataSource.getRepository(deliverySchema);
  }

  findById(id: string): Promise<Delivery | null> {
    return findByUuid(this.deliveries, id);
  }
}
