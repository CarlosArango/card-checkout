import type { AcceptanceResponse } from '@card-checkout/contracts';
import { useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useBlocker, useNavigate } from 'react-router';
import { baseApi } from '../../../infrastructure/api/baseApi';
import {
  createTransaction,
  type PaymentFailure,
} from '../../../infrastructure/api/createTransaction';
import {
  paymentRecorded,
  paymentRefused,
  paymentStarted,
  selectCheckout,
} from '../../../state/checkout/checkoutSlice';
import type { SubmittedCheckout } from '../../../state/checkout/types';

/** Sends the purchase once per press, reusing the key of an attempt that was never answered. */
export function usePayment(card: SubmittedCheckout, cardToken: string) {
  const { productId, brand, last4 } = card;
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { details, installments, attempt } = useSelector(selectCheckout);
  const [paying, setPaying] = useState(false);
  const [failure, setFailure] = useState<PaymentFailure | null>(null);
  // A ref, because state would update too late for a fast second press and for the navigation below.
  const sending = useRef(false);

  const blocker = useBlocker(() => sending.current);
  useEffect(() => {
    if (blocker.state === 'blocked') blocker.reset();
  }, [blocker]);

  const pay = async ({ terms, personalData }: AcceptanceResponse) => {
    if (sending.current) return;
    const idempotencyKey =
      attempt?.productId === productId ? attempt.idempotencyKey : crypto.randomUUID();
    sending.current = true;
    setPaying(true);
    setFailure(null);
    dispatch(paymentStarted({ productId, idempotencyKey }));

    const { email, fullName, phone, address, city, region, postalCode } = details;
    const result = await createTransaction(
      {
        productId,
        quantity: 1,
        customer: { email, fullName, phone },
        delivery: { recipientName: fullName, phone, address, city, region, postalCode },
        card: { token: cardToken, brand, last4 },
        acceptanceToken: terms.token,
        personalDataAuthToken: personalData.token,
        installments,
      },
      idempotencyKey,
    );
    sending.current = false;
    setPaying(false);

    if (result.kind === 'recorded') {
      dispatch(paymentRecorded(result.transactionId));
      void navigate(`/transactions/${result.transactionId}`, {
        replace: true,
        state: { justPaid: true },
      });
      return;
    }
    setFailure(result.kind);
    if (result.kind === 'sold-out' || result.kind === 'unavailable') {
      dispatch(paymentRefused());
      dispatch(baseApi.util.invalidateTags(['Product']));
    }
  };

  return { pay, paying, failure };
}
