import { customerNotFound, deliveryNotFound } from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { aCustomer, aDelivery, mockCustomers, mockDeliveries } from '../../test/fakes';
import { GetCustomer } from './get-customer';
import { GetDelivery } from './get-delivery';

describe('GetCustomer', () => {
  it('returns an existing customer', async () => {
    const customers = mockCustomers();
    customers.findById.mockResolvedValue(aCustomer());
    expect(await new GetCustomer(customers).execute('c1')).toEqual(ok(aCustomer()));
  });

  it('returns customer-not-found for an unknown id', async () => {
    const customers = mockCustomers();
    customers.findById.mockResolvedValue(null);
    expect(await new GetCustomer(customers).execute('nope')).toEqual(err(customerNotFound('nope')));
  });
});

describe('GetDelivery', () => {
  it('returns an existing delivery with its status', async () => {
    const deliveries = mockDeliveries();
    deliveries.findById.mockResolvedValue(aDelivery({ status: 'ASSIGNED' }));
    expect(await new GetDelivery(deliveries).execute('d1')).toEqual(
      ok(aDelivery({ status: 'ASSIGNED' })),
    );
  });

  it('returns delivery-not-found for an unknown id', async () => {
    const deliveries = mockDeliveries();
    deliveries.findById.mockResolvedValue(null);
    expect(await new GetDelivery(deliveries).execute('nope')).toEqual(
      err(deliveryNotFound('nope')),
    );
  });
});
