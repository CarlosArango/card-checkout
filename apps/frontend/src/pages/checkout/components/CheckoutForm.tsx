import { type SubmitEvent, useEffect, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Alert } from '../../../design-system';
import { onlyDigits } from '../../../domain/cardFormat';
import { detectBrand } from '../../../domain/detectBrand';
import { parseExpiry } from '../../../domain/expiry';
import type { TokenizeFailure } from '../../../infrastructure/payment-gateway/tokenizer';
import { useTokenizeCard } from '../../../infrastructure/payment-gateway/TokenizerContext';
import {
  detailSaved,
  installmentsChanged,
  selectCheckout,
  submitted as checkoutSubmitted,
} from '../../../state/checkout/checkoutSlice';
import type { CheckoutDetails } from '../../../state/checkout/types';
import { useFieldErrors } from '../hooks/useFieldErrors';
import { testCard, testDetails } from '../testData';
import { type CardValues, cardValidators, emptyCard } from '../validation/card';
import { normalizeDetails, validateDetail } from '../validation/details';
import { CardFields } from './CardFields';
import { DeliveryFields } from './DeliveryFields';
import { TestDataButton } from './TestDataButton';

type CardField = keyof CardValues;
type DetailField = keyof CheckoutDetails;

const CARD_FIELDS: readonly CardField[] = ['number', 'expiry', 'cvc', 'holder'];
const DETAIL_FIELDS: readonly DetailField[] = [
  'email',
  'fullName',
  'phone',
  'address',
  'city',
  'postalCode',
  'region',
];

const failures: Record<TokenizeFailure, { title: string; text: string }> = {
  rejected: {
    title: 'Your card was not accepted',
    text: 'Check the card details and try again.',
  },
  network: {
    title: "We couldn't reach the payment gateway",
    text: 'Check your connection and try again.',
  },
  unavailable: {
    title: "We couldn't verify your card",
    text: 'Something went wrong. Try again in a moment.',
  },
};

type CheckoutFormProps = {
  id: string;
  productId: string;
  onSubmitting: (submitting: boolean) => void;
  /** How many fields need to be fixed, from the first time Continue finds any. */
  onInvalid: (count: number) => void;
  onToken: (token: string) => void;
};

/** Card values live only in this component's state: never in the store, storage or the URL. */
export function CheckoutForm({
  id,
  productId,
  onSubmitting,
  onInvalid,
  onToken,
}: CheckoutFormProps) {
  const dispatch = useDispatch();
  const tokenize = useTokenizeCard();
  const checkout = useSelector(selectCheckout);

  const [card, setCard] = useState(emptyCard);
  const [details, setDetails] = useState(checkout.details);
  const [failure, setFailure] = useState<TokenizeFailure | null>(null);
  const [cardNeededAgain] = useState(checkout.submitted?.productId === productId);
  const [unconfirmed] = useState(checkout.attempt?.productId === productId);
  const formRef = useRef<HTMLFormElement>(null);
  // A ref, because state would update too late to stop a fast second submit.
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => pending.current?.abort(), []);

  const cardErrors = useFieldErrors(
    CARD_FIELDS,
    (field) => cardValidators[field](card, new Date()),
    (field) => !card[field].trim(),
  );
  const detailErrors = useFieldErrors(
    DETAIL_FIELDS,
    (field) => validateDetail(field, details),
    (field) => !details[field].trim(),
  );
  const [attempted, setAttempted] = useState(false);
  const toFix = attempted ? cardErrors.count + detailErrors.count : 0;

  useEffect(() => onInvalid(toFix), [onInvalid, toFix]);

  const submit = async () => {
    if (pending.current) return;
    setFailure(null);

    const invalidCard = cardErrors.showAll();
    const invalidDetail = detailErrors.showAll();
    const invalid = invalidCard ?? invalidDetail;
    const expiry = parseExpiry(card.expiry);
    if (invalid || !expiry) {
      setAttempted(true);
      formRef.current?.querySelector<HTMLInputElement>(`[name="${invalid}"]`)?.focus();
      return;
    }

    const controller = new AbortController();
    pending.current = controller;
    onSubmitting(true);
    const number = onlyDigits(card.number);
    const result = await tokenize(
      {
        number,
        cvc: card.cvc,
        expMonth: expiry.month,
        expYear: expiry.year,
        holder: card.holder.trim(),
      },
      controller.signal,
    );
    if (controller.signal.aborted) return;
    pending.current = null;
    onSubmitting(false);

    if (!result.ok) {
      setFailure(result.kind);
      return;
    }
    setCard(emptyCard);
    dispatch(
      checkoutSubmitted({
        details: normalizeDetails(details),
        submitted: { productId, brand: detectBrand(number), last4: number.slice(-4) },
      }),
    );
    onToken(result.token);
  };

  const fillWithTestData = () => {
    setCard(testCard(new Date()));
    setDetails(testDetails);
    for (const field of DETAIL_FIELDS) {
      dispatch(detailSaved({ field, value: testDetails[field] }));
    }
  };

  const onSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  };

  return (
    <form ref={formRef} id={id} noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <div className="flex items-center justify-between gap-3">
        <p className="m-0 text-sm text-muted">
          Step 1 of 2. You&apos;ll see the total before you pay.
        </p>
        <TestDataButton onClick={fillWithTestData} />
      </div>
      {unconfirmed && (
        <Alert title="We couldn't confirm your last payment">
          Enter your card again to check it. You won't be charged twice.
        </Alert>
      )}
      {cardNeededAgain && !unconfirmed && (
        <Alert title="Enter your card again">
          For your security we don't keep your card. Your delivery details are still here.
        </Alert>
      )}
      <CardFields
        card={card}
        installments={checkout.installments}
        errorFor={cardErrors.errorFor}
        onBlur={cardErrors.onBlur}
        onChange={(field, value) => setCard((current) => ({ ...current, [field]: value }))}
        onInstallments={(value) => dispatch(installmentsChanged(value))}
      />
      <DeliveryFields
        details={details}
        errorFor={detailErrors.errorFor}
        onBlur={(field) => {
          detailErrors.onBlur(field);
          dispatch(detailSaved({ field, value: details[field] }));
        }}
        onChange={(field, value) => setDetails((current) => ({ ...current, [field]: value }))}
      />
      {failure && (
        <Alert tone="error" title={failures[failure].title}>
          {failures[failure].text}
        </Alert>
      )}
    </form>
  );
}
