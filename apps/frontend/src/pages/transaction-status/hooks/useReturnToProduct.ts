import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

const RETURN_AFTER_MS = 10_000;

/** After a payment, returns to its product once the result is final, unless the customer stays. */
export function useReturnToProduct(productId: string | undefined, final: boolean) {
  const navigate = useNavigate();
  const { state } = useLocation() as { state: { justPaid?: boolean } | null };
  const [staying, setStaying] = useState(false);
  const returning = Boolean(state?.justPaid && final && productId && !staying);

  useEffect(() => {
    if (!returning) return;
    const timer = setTimeout(
      () => void navigate(`/products/${productId}`, { replace: true }),
      RETURN_AFTER_MS,
    );
    return () => clearTimeout(timer);
  }, [navigate, productId, returning]);

  return { returning, stay: () => setStaying(true) };
}
