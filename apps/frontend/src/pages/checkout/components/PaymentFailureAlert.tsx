import { Alert } from '../../../design-system';
import type { PaymentFailure } from '../../../infrastructure/api/createTransaction';

const failures: Record<PaymentFailure, { title: string; text: string }> = {
  unknown: {
    title: "We couldn't confirm your payment",
    text: "Check your connection and pay again. You won't be charged twice.",
  },
  'sold-out': { title: 'It just sold out', text: 'Someone bought the last one before you.' },
  unavailable: {
    title: "This product isn't available",
    text: 'It may have been removed from the store.',
  },
  invalid: { title: 'Check your details', text: 'Some of them were not accepted.' },
};

export function PaymentFailureAlert({ kind }: { kind: PaymentFailure }) {
  return (
    <Alert tone="error" title={failures[kind].title}>
      {failures[kind].text}
    </Alert>
  );
}
