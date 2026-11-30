import type { Middleware } from '@reduxjs/toolkit';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import type { UserEvent } from '@testing-library/user-event';
import { acceptance, detail, headphones, money, pourOver, transaction } from '../../test/fixtures';
import { CHECKOUT_KEY, loadCheckout } from '../../infrastructure/storage/checkoutStorage';
import { fail, held, mockApi, ok, type MockReply, type MockRequest } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

const productPath = `/products/${headphones.id}`;
const product = detail(headphones);
const TOKEN = 'tok_test_secret';

const values = {
  'Card number': '4242424242424242',
  Expiry: '1234',
  CVC: '987',
  'Name on card': 'Holder Person',
  Email: 'ana@example.com',
  'Full name': 'Ana Gómez',
  Phone: '3001234567',
  Address: 'Calle 1 # 2-3',
  City: 'Bogotá',
  'Department or region': 'Cundinamarca',
  'Postal code': '110111',
};

const dialog = () => screen.findByRole('dialog', { name: 'Summary' });
const pay = () => screen.getByRole('button', { name: /^Pay \$/ });
const terms = () => screen.findByRole('checkbox', { name: 'I accept the terms and conditions' });
const personalData = () =>
  screen.getByRole('checkbox', { name: 'I authorize the use of my personal data' });

const fillCard = async (user: UserEvent) => {
  await screen.findByRole('dialog', { name: 'Card and delivery' });
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  await user.click(screen.getByRole('button', { name: 'Continue' }));
  return dialog();
};

type Options = NonNullable<Parameters<typeof renderApp>[1]>;
const open = async (options: Options = {}) => {
  const tokenize = () => Promise.resolve({ ok: true as const, token: TOKEN });
  const app = renderApp(`${productPath}/checkout`, { tokenize, ...options });
  return { ...app, panel: await fillCard(app.user) };
};

const api = (routes: Parameters<typeof mockApi>[0] = {}) =>
  mockApi({
    [productPath]: ok(product),
    '/acceptance': ok(acceptance),
    [`/transactions/${transaction.id}`]: ok(transaction),
    ...routes,
  });

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('summary', () => {
  it("shows the API's amounts, the card, the installments and the delivery", async () => {
    api();
    const { panel } = await open();
    const { getByText, getByRole } = within(panel);
    expect(getByText(headphones.name)).toBeInTheDocument();
    for (const amount of ['$ 349.900', '$ 2.500', '$ 8.000', '$ 360.401']) {
      expect(getByText(money(amount))).toBeInTheDocument();
    }
    expect(getByRole('img', { name: 'Visa' })).toBeInTheDocument();
    expect(getByText('Ending in 4242')).toBeInTheDocument();
    expect(getByText('1 installment')).toBeInTheDocument();
    for (const text of [
      'Ana Gómez',
      '3001234567',
      'Calle 1 # 2-3',
      'Bogotá, Cundinamarca, 110111',
    ]) {
      expect(getByText(text)).toBeInTheDocument();
    }
  });

  it('is a modal dialog that Escape closes back to the product', async () => {
    api();
    const { user, router, panel, container } = await open();
    await terms();
    expect(panel).toContainElement(document.activeElement as HTMLElement);
    expect(container).toHaveAttribute('inert');
    expect(await axe(panel)).toHaveNoViolations();

    await user.keyboard('{Escape}');
    expect(router.state.location.pathname).toBe(productPath);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('acceptance', () => {
  it('links each document in a new tab and starts with nothing accepted', async () => {
    api();
    await open();
    expect(await terms()).not.toBeChecked();
    expect(personalData()).not.toBeChecked();
    for (const [name, href] of [
      ['terms and conditions', acceptance.terms.url],
      ['use of my personal data', acceptance.personalData.url],
    ] as const) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveAttribute('href', href);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    }
  });

  it('enables Pay only when both are accepted', async () => {
    api();
    const { user } = await open();
    await user.click(await terms());
    expect(pay()).toBeDisabled();
    expect(pay()).toHaveAccessibleDescription('Accept both documents to pay');
    await user.click(personalData());
    expect(pay()).toBeEnabled();
    await user.click(await terms());
    expect(pay()).toBeDisabled();
  });

  it.each([
    ['answers 502', fail(502, 'GatewayError')],
    ['cannot be reached', 'network-error' as const],
  ])('offers Retry when the API %s', async (_name, reply) => {
    api({ '/acceptance': [reply, ok(acceptance)] });
    const { user, panel } = await open();
    expect(await screen.findByRole('alert')).toHaveTextContent("We couldn't load the documents");
    expect(pay()).toBeDisabled();
    expect(await axe(panel)).toHaveNoViolations();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await terms()).not.toBeChecked();
  });

  it('asks for the documents each time it opens', async () => {
    const { requests } = api();
    const { user } = await open();
    await user.click(await terms());
    await user.keyboard('{Escape}');
    await user.click(screen.getByRole('button', { name: 'Pay with credit card' }));
    await fillCard(user);
    expect(await terms()).not.toBeChecked();
    expect(requests.filter(({ path }) => path === '/acceptance')).toHaveLength(2);
  });
});

const recorded: MockReply = { status: 201, body: transaction };
const statusPath = `/transactions/${transaction.id}`;

const accept = async (user: UserEvent) => {
  await user.click(await terms());
  await user.click(personalData());
};
const purchases = (requests: MockRequest[]) => requests.filter(({ method }) => method === 'POST');
const keys = (requests: MockRequest[]) =>
  purchases(requests).map(({ headers }) => headers.get('Idempotency-Key'));

describe('payment', () => {
  it('sends one purchase whose key was already saved', async () => {
    let savedKey: string | undefined;
    const { requests } = api({
      'POST /transactions': () => {
        savedKey = loadCheckout()?.attempt?.idempotencyKey;
        return recorded;
      },
    });
    const { user, router } = await open();
    await accept(user);
    await user.click(pay());
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));

    const sent = purchases(requests);
    expect(sent).toHaveLength(1);
    expect(sent[0]!.headers.get('Idempotency-Key')).toMatch(/^[\da-f-]{36}$/);
    expect(savedKey).toBe(sent[0]!.headers.get('Idempotency-Key'));
    expect(sent[0]!.body).toEqual({
      productId: headphones.id,
      quantity: 1,
      customer: { email: 'ana@example.com', fullName: 'Ana Gómez', phone: '3001234567' },
      delivery: {
        recipientName: 'Ana Gómez',
        phone: '3001234567',
        address: 'Calle 1 # 2-3',
        city: 'Bogotá',
        region: 'Cundinamarca',
        postalCode: '110111',
      },
      card: { token: TOKEN, brand: 'VISA', last4: '4242' },
      acceptanceToken: acceptance.terms.token,
      personalDataAuthToken: acceptance.personalData.token,
      installments: 1,
    });
  });

  it('opens the status in place of the summary, with the transaction saved', async () => {
    api({ 'POST /transactions': recorded });
    const { user, router } = await open();
    await accept(user);
    await user.click(pay());
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));
    expect(router.state.historyAction).toBe('REPLACE');
    expect(loadCheckout()).toMatchObject({ attempt: null, transactionId: transaction.id });

    await act(() => router.navigate(-1));
    expect(router.state.location.pathname).toBe(`${productPath}/checkout`);
  });

  it('sends one request when Pay is pressed twice quickly', async () => {
    const { reply, settle } = held();
    const { requests } = api({ 'POST /transactions': reply });
    const { user, router } = await open();
    await accept(user);
    // In one batch, so both presses happen before React renders.
    act(() => {
      pay().click();
      pay().click();
    });
    expect(purchases(requests)).toHaveLength(1);
    settle(recorded);
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));
  });

  it('cannot be left while it is being sent', async () => {
    const { reply, settle } = held();
    api({ 'POST /transactions': reply });
    const { user, router, panel } = await open();
    await accept(user);
    await user.click(pay());
    expect(within(panel).getByText('Processing your payment')).toHaveAttribute('role', 'status');
    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
    expect(await axe(panel)).toHaveNoViolations();

    await user.keyboard('{Escape}');
    await act(() => router.navigate(-1));
    await act(() => router.navigate('/'));
    expect(router.state.location.pathname).toBe(`${productPath}/checkout/summary`);
    expect(panel).toBeInTheDocument();

    settle(recorded);
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));
  });

  it('retries an unknown result with the same key', async () => {
    const { requests } = api({ 'POST /transactions': ['network-error', fail(500), recorded] });
    const { user, router, panel } = await open();
    await accept(user);
    await user.click(pay());
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent("We couldn't confirm your payment");
    expect(alert).toHaveTextContent("You won't be charged twice.");
    expect(await axe(panel)).toHaveNoViolations();

    await user.click(pay());
    await screen.findByRole('alert');
    await user.click(pay());
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));
    expect(keys(requests)).toHaveLength(3);
    expect(new Set(keys(requests)).size).toBe(1);
  });

  it('can be closed after an unknown result', async () => {
    api({ 'POST /transactions': 'network-error' });
    const { user, router } = await open();
    await accept(user);
    await user.click(pay());
    await screen.findByRole('alert');
    await user.keyboard('{Escape}');
    expect(router.state.location.pathname).toBe(productPath);
  });

  it('keeps the key after a refresh while paying, and the form says so', async () => {
    const { requests } = api({ 'POST /transactions': [held().reply, recorded] });
    const { user, unmount } = await open();
    await accept(user);
    await user.click(pay());
    unmount();

    const again = renderApp(`${productPath}/checkout/summary`, {
      tokenize: () => Promise.resolve({ ok: true, token: TOKEN }),
    });
    expect(await screen.findByText("We couldn't confirm your last payment")).toBeInTheDocument();
    expect(screen.queryByText('Enter your card again')).not.toBeInTheDocument();
    expect(screen.getByLabelText('City')).toHaveValue('Bogotá');
    await fillCard(again.user);
    await accept(again.user);
    await again.user.click(pay());
    await waitFor(() => expect(again.router.state.location.pathname).toBe(statusPath));
    expect(new Set(keys(requests)).size).toBe(1);
  });

  it('keeps the key after visiting another product, which does not show the message', async () => {
    const { requests } = api({
      'POST /transactions': ['network-error', recorded],
      [`/products/${pourOver.id}`]: ok(detail(pourOver)),
    });
    const { user, router } = await open();
    await accept(user);
    await user.click(pay());
    await screen.findByRole('alert');

    await act(() => router.navigate(`/products/${pourOver.id}/checkout`));
    await screen.findByRole('dialog', { name: 'Card and delivery' });
    expect(screen.queryByText("We couldn't confirm your last payment")).not.toBeInTheDocument();

    await act(() => router.navigate(`${productPath}/checkout`));
    expect(await screen.findByText("We couldn't confirm your last payment")).toBeInTheDocument();
    await fillCard(user);
    await accept(user);
    await user.click(pay());
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));
    expect(new Set(keys(requests)).size).toBe(1);
  });

  it('says it could not confirm the payment after 20 seconds', async () => {
    jest.useFakeTimers();
    api({ 'POST /transactions': held().reply });
    const { user } = await open({ advanceTimers: (ms) => jest.advanceTimersByTime(ms) });
    await accept(user);
    await user.click(pay());
    await act(() => jest.advanceTimersByTimeAsync(20_000));
    expect(screen.getByRole('alert')).toHaveTextContent("We couldn't confirm your payment");
  });

  it('says the product just sold out, and shows it so', async () => {
    api({
      [productPath]: [ok(product), ok({ ...product, stock: 0 })],
      'POST /transactions': fail(409, 'InsufficientStock'),
    });
    const { user, panel } = await open();
    await accept(user);
    await user.click(pay());
    expect(await screen.findByRole('alert')).toHaveTextContent('It just sold out');
    expect(screen.queryByRole('button', { name: /^Pay \$/ })).not.toBeInTheDocument();
    expect(panel).toContainElement(document.activeElement as HTMLElement);
    expect(loadCheckout()?.attempt).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Back to the product' }));
    expect(await screen.findByText('This product is sold out')).toBeInTheDocument();
  });

  it('links to the store when the product was removed', async () => {
    api({
      [productPath]: [ok(product), fail(404, 'ProductNotFound')],
      'POST /transactions': fail(404, 'ProductNotFound'),
    });
    const { user, panel } = await open();
    await accept(user);
    await user.click(pay());
    expect(await screen.findByRole('alert')).toHaveTextContent("This product isn't available");
    expect(screen.getByRole('link', { name: 'Back to the store' })).toHaveAttribute('href', '/');
    expect(panel).toContainElement(document.activeElement as HTMLElement);
    expect(loadCheckout()?.attempt).toBeNull();
  });

  it('offers to edit rejected details, keeping the key', async () => {
    const { requests } = api({ 'POST /transactions': [fail(400), recorded] });
    const { user, router } = await open();
    await accept(user);
    await user.click(pay());
    expect(await screen.findByRole('alert')).toHaveTextContent('Check your details');
    await user.click(screen.getByRole('button', { name: 'Edit the details' }));
    expect(await screen.findByText("We couldn't confirm your last payment")).toBeInTheDocument();
    await fillCard(user);
    await accept(user);
    await user.click(pay());
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));
    expect(new Set(keys(requests)).size).toBe(1);
  });
});

describe('card token', () => {
  it('stays out of the store, actions, storage, history and URL through the payment', async () => {
    const actions: unknown[] = [];
    const record: Middleware = () => (next) => (action) => {
      actions.push(action);
      return next(action);
    };
    api({ 'POST /transactions': ['network-error', recorded] });
    const { user, router, store } = await open({ middleware: [record] });
    const places = () =>
      JSON.stringify({
        state: store.getState(),
        actions,
        local: { ...localStorage },
        session: { ...sessionStorage },
        history: [window.history.state, router.state.location, window.location.href],
      });
    const expectNoSecrets = () => {
      for (const secret of [
        TOKEN,
        '4242424242424242',
        '4242 4242',
        '12/34',
        '"987"',
        'Holder Person',
      ]) {
        expect(places()).not.toContain(secret);
      }
    };

    await accept(user);
    await user.click(pay());
    await screen.findByRole('alert');
    expectNoSecrets();
    await user.click(pay());
    await waitFor(() => expect(router.state.location.pathname).toBe(statusPath));
    expect(actions).toContainEqual(expect.objectContaining({ type: 'checkout/paymentRecorded' }));
    expect(localStorage.getItem(CHECKOUT_KEY)).toContain(transaction.id);
    expectNoSecrets();
  });
});
