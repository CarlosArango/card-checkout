import type { Delivery } from './delivery';

export interface DeliveryRepository {
  findById(id: string): Promise<Delivery | null>;
}
