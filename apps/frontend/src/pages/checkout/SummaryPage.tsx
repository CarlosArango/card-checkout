import { useSelector } from 'react-redux';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Modal } from '../../design-system';
import { selectCheckout } from '../../state/checkout/checkoutSlice';
import { useCheckoutOutlet } from '../../state/checkout/outletContext';

export function SummaryPage() {
  const { productId } = useParams();
  const navigate = useNavigate();
  const { cardToken } = useCheckoutOutlet();
  const { submitted } = useSelector(selectCheckout);

  if (!cardToken || submitted?.productId !== productId) {
    return <Navigate to=".." relative="path" replace />;
  }

  return (
    <Modal open title="Summary" onClose={() => void navigate('../..', { relative: 'path' })}>
      <p className="m-0 text-base text-muted">The summary comes next.</p>
    </Modal>
  );
}
