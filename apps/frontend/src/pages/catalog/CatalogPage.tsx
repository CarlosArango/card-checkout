import type { ProductResponse } from '@card-checkout/contracts';
import { useId } from 'react';
import { Link } from 'react-router';
import { Alert, Button, focusRing, Price, ProductImage, Skeleton } from '../../design-system';
import { toUiError } from '../../infrastructure/api/uiError';
import { useListProductsQuery } from './api';
import { StockBadge } from './StockBadge';

const grid = 'm-0 grid list-none grid-cols-1 gap-5 p-0 md:grid-cols-2 lg:grid-cols-3';

export function CatalogPage() {
  const { data, error, isLoading, isFetching, refetch } = useListProductsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  });

  let content;
  if (isLoading) content = <CatalogSkeleton />;
  else if (!data) {
    const network = toUiError(error).kind === 'network';
    content = (
      <div className="flex flex-col items-start gap-4">
        <Alert tone="error" title="We couldn't load the products" className="w-full">
          {network
            ? 'Check your connection and try again.'
            : 'Something went wrong on our side. Try again in a moment.'}
        </Alert>
        <Button variant="secondary" loading={isFetching} onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
  } else if (data.length === 0) {
    content = <p className="m-0 text-base text-muted">There are no products yet.</p>;
  } else {
    content = (
      <ul className={grid}>
        {data.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </ul>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 pb-14 md:px-8">
      <div className="flex flex-col gap-1 px-1 pt-2">
        <h1 className="m-0 text-3xl font-bold tracking-[-0.03em]">Shop</h1>
        <p className="m-0 text-base text-muted">Small things, delivered to your door.</p>
      </div>
      {content}
    </div>
  );
}

function ProductCard({ product }: { product: ProductResponse }) {
  const nameId = useId();
  return (
    <li>
      <Link
        to={`/products/${product.id}`}
        aria-labelledby={nameId}
        className={`flex h-full flex-col gap-3 rounded-card bg-surface p-3 pb-5 text-ink no-underline shadow-float transition motion-safe:hover:-translate-y-0.5 ${focusRing}`}
      >
        <div className="relative">
          <ProductImage src={product.imageUrl} alt={product.name} />
          <StockBadge stock={product.stock} className="absolute bottom-3 left-3" />
        </div>
        <div className="flex flex-col gap-1 px-2">
          <h2 id={nameId} className="m-0 text-lg font-bold tracking-[-0.02em]">
            {product.name}
          </h2>
          <Price cents={product.priceInCents} size="sm" />
        </div>
      </Link>
    </li>
  );
}

function CatalogSkeleton() {
  return (
    <ul className={grid} aria-busy="true">
      {[1, 2, 3].map((key) => (
        <li key={key} className="flex flex-col gap-3 rounded-card bg-surface p-3 pb-5 shadow-float">
          <Skeleton height="auto" shape="photo" className="aspect-[4/3]" />
          <div className="flex flex-col gap-2 px-2">
            <Skeleton height={20} width="75%" shape="pill" />
            <Skeleton height={16} width="35%" shape="pill" />
          </div>
        </li>
      ))}
    </ul>
  );
}
