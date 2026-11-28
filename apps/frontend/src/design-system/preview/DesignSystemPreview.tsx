import type { CardBrand } from '@card-checkout/contracts';
import { type ReactNode, useEffect, useState } from 'react';
import {
  Alert,
  Backdrop,
  Badge,
  Button,
  CardBrandLogo,
  ChipGroup,
  Field,
  HeartIcon,
  IconButton,
  Modal,
  Price,
  Skeleton,
  Spinner,
  TruckIcon,
} from '..';

const swatches = [
  ['canvas', 'bg-canvas'],
  ['surface', 'bg-surface'],
  ['ink', 'bg-ink'],
  ['muted', 'bg-muted'],
  ['primary', 'bg-primary'],
  ['line', 'bg-line'],
  ['line-strong', 'bg-line-strong'],
  ['butter', 'bg-butter'],
  ['success', 'bg-success'],
  ['error', 'bg-error'],
] as const;

const brands: CardBrand[] = ['VISA', 'MASTERCARD', 'AMEX', 'DINERS', 'OTHER'];
const installments = ['1', '3', '6', '12'].map((value) => ({ value, label: value }));

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-5 rounded-card bg-surface p-6 shadow-float md:p-8">
      <h2 className="m-0 text-xl font-bold tracking-[-0.01em]">{title}</h2>
      {children}
    </section>
  );
}

function Row({ children }: { children: ReactNode }) {
  return <div className="flex flex-wrap items-center gap-3">{children}</div>;
}

export function DesignSystemPreview() {
  const [modalOpen, setModalOpen] = useState(false);
  const [paying, setPaying] = useState(false);
  const [installment, setInstallment] = useState('1');

  useEffect(() => {
    if (!paying) return;
    const timer = setTimeout(() => setPaying(false), 2500);
    return () => clearTimeout(timer);
  }, [paying]);

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 py-8 md:px-8 md:py-14">
      <header className="flex flex-col items-center gap-2 text-center">
        <span className="text-xl font-extrabold tracking-[-0.03em]">
          tiendita<span className="text-primary">.</span>
        </span>
        <h1 className="m-0 text-3xl font-bold tracking-[-0.03em] md:text-5xl">
          Tiendita design system
        </h1>
        <p className="m-0 max-w-xl text-base leading-relaxed text-muted">
          Every token, component and state, for review before the pages use them.
        </p>
      </header>

      <Section title="Color">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-5">
          {swatches.map(([name, className]) => (
            <div key={name} className="flex flex-col gap-2">
              <div className={`h-16 rounded-2xl border border-line ${className}`} />
              <strong className="text-sm">{name}</strong>
            </div>
          ))}
        </div>
      </Section>

      <div className="grid gap-6 md:grid-cols-2">
        <Section title="Type">
          <span className="text-3xl font-bold tracking-[-0.03em]">Canvas weekender bag</span>
          <p className="m-0 text-base leading-relaxed text-muted">
            Water-resistant canvas bag with leather handles, sized for two nights away.
          </p>
          <Row>
            <Price cents={8990000} size="lg" />
            <Price cents={8990000} />
            <Price cents={800000} size="sm" />
          </Row>
        </Section>

        <Section title="Badges and card brands">
          <Row>
            <Badge variant="stock">Only 5 left</Badge>
            <Badge>New</Badge>
          </Row>
          <Row>
            {brands.map((brand) => (
              <CardBrandLogo key={brand} brand={brand} />
            ))}
          </Row>
        </Section>

        <Section title="Buttons">
          <Row>
            <Button onClick={() => setModalOpen(true)}>Pay with card</Button>
            <Button variant="secondary">Back to product</Button>
          </Row>
          <Row>
            <Button loading>Pay with card</Button>
            <Button disabled disabledReason="This product is out of stock">
              Pay with card
            </Button>
          </Row>
          <Row>
            <IconButton label="Save" icon={<HeartIcon />} />
            <IconButton label="Delivery" variant="quiet" icon={<TruckIcon />} />
            <Button variant="secondary" onClick={() => setPaying(true)}>
              Show backdrop
            </Button>
          </Row>
        </Section>

        <Section title="Fields and chips">
          <Field label="Email" type="email" autoComplete="email" placeholder="you@example.com" />
          <Field
            label="Card number"
            inputMode="numeric"
            defaultValue="4242 4242 4242 4242"
            trailing={<CardBrandLogo brand="VISA" />}
          />
          <Field label="CVC" inputMode="numeric" defaultValue="12" error="3 digits on the back" />
          <Field label="Phone" inputMode="tel" hint="10 digits, no spaces" />
          <ChipGroup
            label="Installments"
            options={installments}
            value={installment}
            onChange={setInstallment}
          />
        </Section>

        <Section title="Alerts">
          <Alert>Fees are shown before paying.</Alert>
          <Alert tone="success" title="Payment approved">
            Your order is on its way.
          </Alert>
          <Alert tone="error" title="Payment declined">
            Try another card or check its details.
          </Alert>
        </Section>

        <Section title="Loading">
          <Skeleton height={180} shape="photo" />
          <Skeleton height={20} width="70%" shape="pill" />
          <Skeleton height={20} width="40%" shape="pill" />
          <Spinner label="Checking your payment" />
        </Section>
      </div>

      <Modal
        open={modalOpen}
        title="Card and delivery"
        onClose={() => setModalOpen(false)}
        footer={
          <Button fullWidth onClick={() => setModalOpen(false)}>
            Continue to summary
          </Button>
        }
      >
        <div className="flex flex-col gap-4">
          <h3 className="m-0 text-xl font-bold tracking-[-0.02em]">Your card</h3>
          <Field
            label="Card number"
            inputMode="numeric"
            trailing={<CardBrandLogo brand="OTHER" />}
          />
          <div className="grid grid-cols-2 gap-3">
            <Field label="Expiry (MM/YY)" inputMode="numeric" />
            <Field label="CVC" inputMode="numeric" />
          </div>
          <ChipGroup
            label="Installments"
            options={installments}
            value={installment}
            onChange={setInstallment}
          />
        </div>
      </Modal>

      {paying && (
        <Backdrop>
          <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-8 py-6 shadow-dialog">
            <Spinner label="Processing your payment" delayMs={0} />
            <span className="text-base font-semibold">Processing your payment</span>
          </div>
        </Backdrop>
      )}
    </div>
  );
}
