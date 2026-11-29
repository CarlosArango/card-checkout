import { productNotFound } from '../../shared/errors';
import { err, ok } from '../../shared/result';
import { aProduct, fees, mockProducts } from '../../test/fakes';
import { GetProduct } from './get-product';
import { ListProducts } from './list-products';

describe('ListProducts', () => {
  it('returns every product with its stock', async () => {
    const products = mockProducts();
    const list = [aProduct(), aProduct({ id: 'p2', stock: 0 })];
    products.findAll.mockResolvedValue(list);
    expect(await new ListProducts(products).execute()).toEqual(ok(list));
  });

  it('returns an empty list when there are no products', async () => {
    const products = mockProducts();
    products.findAll.mockResolvedValue([]);
    expect(await new ListProducts(products).execute()).toEqual(ok([]));
  });
});

describe('GetProduct', () => {
  it('returns the product with the configured fees and the total for one unit', async () => {
    const products = mockProducts();
    products.findById.mockResolvedValue(aProduct());
    expect(await new GetProduct(products, fees).execute('p1')).toEqual(
      ok({
        ...aProduct(),
        baseFeeInCents: 250000,
        deliveryFeeInCents: 800000,
        totalInCents: 1150000,
      }),
    );
  });

  it('returns product-not-found for an unknown id', async () => {
    const products = mockProducts();
    products.findById.mockResolvedValue(null);
    expect(await new GetProduct(products, fees).execute('nope')).toEqual(
      err(productNotFound('nope')),
    );
  });
});
