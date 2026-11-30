import { useEffect, useId, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Navigate, useNavigate, useParams } from 'react-router';
import { Button, Modal } from '../../design-system';
import { opened } from '../../state/checkout/checkoutSlice';
import { useCheckoutOutlet } from '../../state/checkout/outletContext';
import { CheckoutForm } from './components/CheckoutForm';

export function CheckoutPage() {
  const { productId = '' } = useParams();
  const { product } = useCheckoutOutlet();
  if (product.stock <= 0) return <Navigate to=".." relative="path" replace />;
  return <CheckoutModal key={productId} productId={productId} />;
}

function CheckoutModal({ productId }: { productId: string }) {
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const { setCardToken } = useCheckoutOutlet();
  const formId = useId();
  const [submitting, setSubmitting] = useState(false);
  const [toFix, setToFix] = useState(0);

  // Coming back to the form always asks for the card again, so at most one token exists.
  useEffect(() => {
    setCardToken(null);
    dispatch(opened(productId));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the form opens
  }, []);

  return (
    <Modal
      open
      title="Card and delivery"
      closeOnOutsidePress={false}
      onClose={() => void navigate('..', { relative: 'path' })}
      footer={
        <>
          <p
            role="status"
            className="m-0 text-center text-sm font-semibold text-error not-empty:mb-3"
          >
            {toFix > 0 && (toFix === 1 ? '1 field to fix' : `${toFix} fields to fix`)}
          </p>
          <Button type="submit" form={formId} loading={submitting} fullWidth>
            Continue
          </Button>
        </>
      }
    >
      <CheckoutForm
        id={formId}
        productId={productId}
        onSubmitting={setSubmitting}
        onInvalid={setToFix}
        onToken={(token) => {
          setCardToken(token);
          void navigate('summary');
        }}
      />
    </Modal>
  );
}
