import type { ProductDetailResponse } from '@card-checkout/contracts';
import { useSelector } from 'react-redux';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { Backdrop, Button, buttonStyles } from '../../design-system';
import { formatCop } from '../../domain/money';
import { selectCheckout } from '../../state/checkout/checkoutSlice';
import { useCheckoutOutlet } from '../../state/checkout/outletContext';
import type { SubmittedCheckout } from '../../state/checkout/types';
import { AcceptanceFields } from './components/AcceptanceFields';
import { PaymentFailureAlert } from './components/PaymentFailureAlert';
import { SummaryDetails } from './components/SummaryDetails';
import { SummaryPanel } from './components/SummaryPanel';
import { useAcceptance } from './hooks/useAcceptance';
import { usePayment } from './hooks/usePayment';

export function SummaryPage() {
  const { productId } = useParams();
  const { product, cardToken } = useCheckoutOutlet();
  const { submitted } = useSelector(selectCheckout);

  if (!cardToken || !submitted || submitted.productId !== productId) {
    return <Navigate to=".." relative="path" replace />;
  }
  return <Summary product={product} card={submitted} cardToken={cardToken} />;
}

type SummaryProps = {
  product: ProductDetailResponse;
  card: SubmittedCheckout;
  cardToken: string;
};

function Summary({ product, card, cardToken }: SummaryProps) {
  const navigate = useNavigate();
  const { details, installments } = useSelector(selectCheckout);
  const acceptance = useAcceptance();
  const { documents, accepted } = acceptance;
  const { pay, paying, failure } = usePayment(card, cardToken);
  const toProduct = () => void navigate('../..', { relative: 'path' });

  let actions;
  if (failure === 'sold-out') {
    actions = (
      <Button variant="secondary" fullWidth onClick={toProduct}>
        Back to the product
      </Button>
    );
  } else if (failure === 'unavailable') {
    actions = (
      <Link to="/" className={buttonStyles('secondary', true)}>
        Back to the store
      </Link>
    );
  } else if (failure === 'invalid') {
    actions = (
      <Button fullWidth onClick={() => void navigate('..', { relative: 'path', replace: true })}>
        Edit the details
      </Button>
    );
  } else {
    actions = (
      <Button
        fullWidth
        loading={paying}
        disabled={!accepted}
        disabledReason="Accept both documents to pay"
        onClick={() => documents && void pay(documents)}
      >
        Pay {formatCop(product.totalInCents)}
      </Button>
    );
  }
  const refused = failure === 'sold-out' || failure === 'unavailable';

  return (
    <Backdrop>
      <SummaryPanel
        onClose={paying ? undefined : toProduct}
        footer={
          <>
            {failure && <PaymentFailureAlert kind={failure} />}
            <p role="status" className={paying ? 'm-0 text-center text-[15px]' : 'sr-only'}>
              {paying && 'Processing your payment'}
            </p>
            {actions}
          </>
        }
      >
        <SummaryDetails {...{ product, card, installments, details }} />
        {!refused && <AcceptanceFields acceptance={acceptance} disabled={paying} />}
      </SummaryPanel>
    </Backdrop>
  );
}
