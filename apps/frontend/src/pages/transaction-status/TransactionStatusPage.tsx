import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { Link, useParams } from 'react-router';
import { Button, buttonStyles } from '../../design-system';
import { baseApi } from '../../infrastructure/api/baseApi';
import { purchaseCompleted } from '../../state/checkout/checkoutSlice';
import { TransactionDetails } from './components/TransactionDetails';
import { useReturnToProduct } from './hooks/useReturnToProduct';
import { useTransactionPolling } from './hooks/useTransactionPolling';

const messages = {
  loading: { title: 'Loading your payment', text: 'One moment, please.' },
  failed: {
    title: "We couldn't load your payment",
    text: 'Check your connection and try again.',
  },
  notFound: {
    title: 'Payment not found',
    text: "We couldn't find this payment. The link may be wrong.",
  },
  PENDING: {
    title: 'Processing your payment',
    text: 'This page updates on its own when the result arrives.',
  },
  APPROVED: {
    title: 'Payment approved',
    text: 'Thank you. Your delivery is being prepared.',
  },
  DECLINED: {
    title: 'Card declined',
    text: 'Your card was declined. You can try again with another one.',
  },
  ERROR: {
    title: "The payment couldn't be completed",
    text: 'If you see a charge on your statement, keep this reference.',
  },
};

export function TransactionStatusPage() {
  const { id = '' } = useParams();
  return <Status key={id} id={id} />;
}

function Status({ id }: { id: string }) {
  const dispatch = useDispatch();
  const heading = useRef<HTMLHeadingElement>(null);
  const { transaction, notFound, failed, slow, retry } = useTransactionPolling(id);
  const status = transaction?.status;
  const { returning, stay } = useReturnToProduct(
    transaction?.productId,
    status !== undefined && status !== 'PENDING',
  );

  useEffect(() => heading.current?.focus(), []);

  // Recording and settling a payment both move the stock.
  useEffect(() => {
    dispatch(baseApi.util.invalidateTags(['Product']));
    if (status === 'APPROVED') dispatch(purchaseCompleted(id));
  }, [dispatch, id, status]);

  const { title, text } =
    messages[status ?? (notFound ? 'notFound' : failed ? 'failed' : 'loading')];

  return (
    <section className="mx-auto flex w-full max-w-md flex-col items-center gap-6 px-4 pt-8 pb-14 text-center">
      <div aria-live="polite" className="flex flex-col gap-2">
        <h1
          ref={heading}
          tabIndex={-1}
          className="m-0 text-3xl font-bold tracking-[-0.03em] outline-none"
        >
          {title}
        </h1>
        <p className="m-0 text-base text-muted">{text}</p>
        {returning && (
          <p className="m-0 text-base text-ink">You'll go back to the product in 10 seconds.</p>
        )}
        {slow && (
          <p className="m-0 text-base text-ink">
            It's taking longer than usual. You can leave this page: your payment goes on.
          </p>
        )}
      </div>

      {transaction && <TransactionDetails transaction={transaction} />}

      <div className="flex w-full flex-col gap-3">
        {failed && (
          <Button variant="secondary" fullWidth onClick={retry}>
            Retry
          </Button>
        )}
        {notFound && (
          <Link to="/" className={buttonStyles('secondary', true)}>
            Back to the store
          </Link>
        )}
        {transaction && (status === 'DECLINED' || status === 'ERROR') && (
          <Link
            to={`/products/${transaction.productId}/checkout`}
            className={buttonStyles('primary', true)}
          >
            Try again
          </Link>
        )}
        {transaction && (status !== 'PENDING' || slow) && (
          <Link
            to={`/products/${transaction.productId}`}
            className={buttonStyles('secondary', true)}
          >
            Back to the product
          </Link>
        )}
        {returning && (
          <Button
            variant="secondary"
            fullWidth
            onClick={() => {
              stay();
              heading.current?.focus();
            }}
          >
            Stay on this page
          </Button>
        )}
      </div>
    </section>
  );
}
