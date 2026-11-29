import type { ProductDetailResponse } from '@card-checkout/contracts';
import { useSelector } from 'react-redux';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Backdrop, Button } from '../../design-system';
import { formatCop } from '../../domain/money';
import { selectCheckout } from '../../state/checkout/checkoutSlice';
import { useCheckoutOutlet } from '../../state/checkout/outletContext';
import type { SubmittedCheckout } from '../../state/checkout/types';
import { AcceptanceFields } from './components/AcceptanceFields';
import { SummaryDetails } from './components/SummaryDetails';
import { SummaryPanel } from './components/SummaryPanel';
import { useAcceptance } from './hooks/useAcceptance';

export function SummaryPage() {
  const { productId } = useParams();
  const { product, cardToken } = useCheckoutOutlet();
  const { submitted } = useSelector(selectCheckout);

  if (!cardToken || !submitted || submitted.productId !== productId) {
    return <Navigate to=".." relative="path" replace />;
  }
  return <Summary product={product} card={submitted} />;
}

function Summary({ product, card }: { product: ProductDetailResponse; card: SubmittedCheckout }) {
  const navigate = useNavigate();
  const { details, installments } = useSelector(selectCheckout);
  const acceptance = useAcceptance();

  return (
    <Backdrop>
      <SummaryPanel
        onClose={() => void navigate('../..', { relative: 'path' })}
        footer={
          <Button
            fullWidth
            disabled={!acceptance.accepted}
            disabledReason="Accept both documents to pay"
          >
            Pay {formatCop(product.totalInCents)}
          </Button>
        }
      >
        <SummaryDetails {...{ product, card, installments, details }} />
        <AcceptanceFields acceptance={acceptance} disabled={false} />
      </SummaryPanel>
    </Backdrop>
  );
}
