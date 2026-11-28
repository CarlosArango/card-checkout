import { EntitySchema } from 'typeorm';
import type { Customer } from '../../../domain/customer/customer';
import type { Delivery } from '../../../domain/delivery/delivery';
import type { Product } from '../../../domain/product/product';

export const productSchema = new EntitySchema<Product>({
  name: 'Product',
  tableName: 'products',
  columns: {
    id: { type: 'uuid', primary: true },
    name: { type: 'text' },
    description: { type: 'text' },
    priceInCents: { type: 'integer', name: 'price_in_cents' },
    stock: { type: 'integer' },
    imageUrl: { type: 'text', name: 'image_url' },
  },
});

export const customerSchema = new EntitySchema<Customer>({
  name: 'Customer',
  tableName: 'customers',
  columns: {
    id: { type: 'uuid', primary: true },
    email: { type: 'text' },
    fullName: { type: 'text', name: 'full_name' },
    phone: { type: 'text' },
  },
});

export const deliverySchema = new EntitySchema<Delivery>({
  name: 'Delivery',
  tableName: 'deliveries',
  columns: {
    id: { type: 'uuid', primary: true },
    transactionId: { type: 'uuid', name: 'transaction_id' },
    customerId: { type: 'uuid', name: 'customer_id' },
    recipientName: { type: 'text', name: 'recipient_name' },
    phone: { type: 'text' },
    address: { type: 'text' },
    city: { type: 'text' },
    region: { type: 'text' },
    postalCode: { type: 'text', name: 'postal_code' },
    status: { type: 'text' },
  },
});
