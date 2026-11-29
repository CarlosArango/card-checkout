import { useState } from 'react';
import { Outlet, useParams } from 'react-router';
import { type CheckoutOutletContext, useProductOutlet } from '../../state/checkout/outletContext';

/** Holds the card token in memory for the checkout pages; a refresh or leaving discards it. */
export function CheckoutFlow() {
  const { productId = '' } = useParams();
  const { soldOut } = useProductOutlet();
  const [card, setCard] = useState<{ productId: string; token: string } | null>(null);

  const context: CheckoutOutletContext = {
    soldOut,
    // The route stays mounted when only the product changes.
    cardToken: card?.productId === productId ? card.token : null,
    setCardToken: (token) => setCard(token === null ? null : { productId, token }),
  };
  return <Outlet context={context} />;
}
