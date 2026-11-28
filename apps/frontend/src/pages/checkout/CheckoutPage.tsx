import { useNavigate } from 'react-router';
import { Modal } from '../../design-system';

export function CheckoutPage() {
  const navigate = useNavigate();
  return (
    <Modal open title="Card and delivery" onClose={() => void navigate('..', { relative: 'path' })}>
      <p className="m-0 text-base text-muted">The card and delivery form comes next.</p>
    </Modal>
  );
}
