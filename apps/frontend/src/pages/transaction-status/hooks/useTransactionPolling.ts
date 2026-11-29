import { useDelayedFlag } from '../../../design-system';
import { getTransaction } from '../api';

const POLL_MS = 2_000;
const SLOW_POLL_MS = 5_000;
const SLOW_AFTER_MS = 30_000;

/** Follows a transaction until its status is final. A failed poll keeps the last answer. */
export function useTransactionPolling(id: string) {
  const { currentData, error, isFetching } = getTransaction.useQueryState(id);
  const status = error && 'status' in error ? error.status : undefined;
  const notFound = status === 404 || status === 400;

  const following = currentData?.status === 'PENDING' && !notFound;
  const slow = useDelayedFlag(following, SLOW_AFTER_MS);
  const { refetch } = getTransaction.useQuerySubscription(id, {
    refetchOnMountOrArgChange: true,
    pollingInterval: following ? (slow ? SLOW_POLL_MS : POLL_MS) : 0,
  });

  return {
    transaction: notFound ? undefined : currentData,
    notFound,
    failed: Boolean(error) && !notFound && !currentData && !isFetching,
    slow,
    retry: () => void refetch(),
  };
}
