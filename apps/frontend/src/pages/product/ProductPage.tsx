import type { ProductDetailResponse } from '@card-checkout/contracts';
import { Link, Outlet, useNavigate, useParams } from 'react-router';
import {
  Alert,
  Button,
  buttonStyles,
  Price,
  ProductImage,
  Skeleton,
  TruckIcon,
} from '../../design-system';
import { formatCop } from '../../domain/money';
import { toUiError } from '../../infrastructure/api/uiError';
import type { ProductOutletContext } from '../../state/checkout/outletContext';
import { useGetProductQuery } from './api';
import { StockBadge } from './StockBadge';

const layout =
  'mx-auto w-full max-w-5xl px-4 pb-40 md:px-8 lg:grid lg:grid-cols-2 lg:items-start lg:gap-12 lg:pb-16';

export function ProductPage() {
  const { productId = '' } = useParams();
  const { data, error, isLoading, isFetching, refetch } = useGetProductQuery(productId, {
    refetchOnMountOrArgChange: true,
  });

  if (isLoading) return <ProductSkeleton />;

  if (!data) {
    const { kind } = toUiError(error);
    if (kind === 'not-found' || kind === 'validation') return <Unavailable />;
    return (
      <div className="mx-auto flex w-full max-w-xl flex-col items-start gap-4 px-4 py-8">
        <Alert tone="error" title="We couldn't load this product" className="w-full">
          {kind === 'network'
            ? 'Check your connection and try again.'
            : 'Something went wrong on our side. Try again in a moment.'}
        </Alert>
        <Button variant="secondary" loading={isFetching} onClick={() => void refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <>
      <ProductDetails product={data} />
      <Outlet context={{ soldOut: data.stock <= 0 } satisfies ProductOutletContext} />
    </>
  );
}

function ProductDetails({ product }: { product: ProductDetailResponse }) {
  const navigate = useNavigate();
  const soldOut = product.stock <= 0;

  return (
    <article className={layout}>
      <div className="relative">
        <ProductImage src={product.imageUrl} alt={product.name} priority tone="surface" />
        <StockBadge stock={product.stock} className="absolute bottom-4 left-4" />
      </div>

      <div className="flex flex-col items-center gap-3 pt-7 text-center lg:items-start lg:pt-6 lg:text-left">
        <h1 className="m-0 text-[26px] leading-tight font-bold tracking-[-0.03em] lg:text-4xl">
          {product.name}
        </h1>
        <p className="m-0 text-[15px] leading-relaxed text-muted lg:text-base">
          {product.description}
        </p>
        <hr className="my-2 w-full border-0 border-t border-line" />
        <p className="m-0 flex items-center gap-2.5 text-sm text-muted">
          <TruckIcon className="shrink-0 text-ink" />
          Delivered to your door · {formatCop(product.deliveryFeeInCents)}
        </p>

        <div
          data-testid="buy-bar"
          className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 border-t border-line bg-surface pt-3.5 pr-[max(1.25rem,env(safe-area-inset-right))] pb-[max(1.875rem,env(safe-area-inset-bottom))] pl-[max(1.25rem,env(safe-area-inset-left))] lg:static lg:mt-6 lg:w-full lg:border-0 lg:bg-transparent lg:p-0"
        >
          <div className="flex flex-col text-left">
            <Price cents={product.priceInCents} />
            <span className="text-[13px] text-muted">Fees shown before paying</span>
          </div>
          <Button
            disabled={soldOut}
            disabledReason={soldOut ? 'This product is sold out' : undefined}
            onClick={() => void navigate('checkout')}
          >
            Pay with card
          </Button>
        </div>
      </div>
    </article>
  );
}

function ProductSkeleton() {
  return (
    <div className={layout} aria-busy="true">
      <Skeleton height="auto" shape="photo" className="aspect-[4/3]" />
      <div className="flex flex-col items-center gap-3 pt-7 lg:items-start lg:pt-6">
        <Skeleton height={28} width="80%" shape="pill" />
        <Skeleton height={16} width="95%" shape="pill" />
        <Skeleton height={16} width="70%" shape="pill" />
      </div>
    </div>
  );
}

function Unavailable() {
  return (
    <section className="mx-auto flex max-w-md flex-col items-center gap-4 px-5 py-16 text-center">
      <h1 className="m-0 text-3xl font-bold tracking-[-0.03em]">This product isn't available</h1>
      <p className="m-0 text-base text-muted">It may have been removed, or the link is wrong.</p>
      <Link to="/" className={buttonStyles('secondary')}>
        Back to the store
      </Link>
    </section>
  );
}
