import type { TransactionStatus } from '@card-checkout/contracts';
import { act, fireEvent, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import { loadCheckout, saveCheckout } from '../../infrastructure/storage/checkoutStorage';
import { initialCheckout } from '../../state/checkout/checkoutSlice';
import { acceptance, detail, headphones, money, transaction } from '../../test/fixtures';
import { fail, held, mockApi, ok } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';

const statusPath = `/transactions/${transaction.id}`;
const productPath = `/products/${headphones.id}`;
const otherId = '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f90';
const as = (status: TransactionStatus) => ok({ ...transaction, status });

const saved = {
  ...initialCheckout,
  details: {
    email: 'ana@example.com',
    fullName: 'Ana Gómez',
    phone: '3001234567',
    address: 'Calle 1 # 2-3',
    city: 'Bogotá',
    region: 'Cundinamarca',
    postalCode: '110111',
  },
  submitted: { productId: headphones.id, brand: 'VISA' as const, last4: '4242' },
  transactionId: transaction.id,
};

const heading = (name: string) => screen.findByRole('heading', { level: 1, name });
// RTK Query batches notifications in timers, so answers need a little more time to render.
const wait = async (ms: number) => {
  await act(() => jest.advanceTimersByTimeAsync(ms));
  for (let i = 0; i < 5; i++) await act(() => jest.advanceTimersByTimeAsync(10));
};

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('following the transaction', () => {
  beforeEach(() => jest.useFakeTimers());

  it('goes from pending to approved in one live region, and stops asking', async () => {
    const { requests } = mockApi({ [statusPath]: [as('PENDING'), as('APPROVED')] });
    renderApp(statusPath);
    await wait(0);
    const title = screen.getByRole('heading', { level: 1 });
    const region = title.closest('[aria-live="polite"]');
    expect(region).toHaveTextContent('Processing your payment');
    expect(requests).toHaveLength(1);

    await wait(2_000);
    expect(screen.getByRole('heading', { level: 1 }).closest('[aria-live]')).toBe(region);
    expect(region).toHaveTextContent('Payment approved');
    await wait(60_000);
    expect(requests).toHaveLength(2);
  });

  it('shows the reference, amounts and card of the API', async () => {
    mockApi({ [statusPath]: as('PENDING') });
    renderApp(statusPath);
    await wait(0);
    expect(screen.getByText('CC-TEST-1')).toBeInTheDocument();
    for (const amount of ['$ 349.900', '$ 2.500', '$ 8.000', '$ 360.401']) {
      expect(screen.getByText(money(amount))).toBeInTheDocument();
    }
    expect(screen.getByRole('img', { name: 'Visa' })).toBeInTheDocument();
    expect(screen.getByText(/Ending in 4242/)).toBeInTheDocument();
  });

  it('keeps following after a refresh', async () => {
    const { requests } = mockApi({ [statusPath]: [as('PENDING'), as('PENDING'), as('DECLINED')] });
    const { unmount } = renderApp(statusPath);
    await wait(0);
    unmount();
    renderApp(statusPath);
    await wait(0);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Processing');
    await wait(2_000);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Card declined');
    expect(requests).toHaveLength(3);
  });

  it('slows down after 30 seconds and says it takes longer than usual', async () => {
    const { requests } = mockApi({ [statusPath]: as('PENDING') });
    renderApp(statusPath);
    await wait(0);
    await wait(29_000);
    expect(screen.queryByText(/longer than usual/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Back to the product' })).not.toBeInTheDocument();
    expect(requests).toHaveLength(15);

    await wait(1_500);
    expect(screen.getByText(/longer than usual/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the product' })).toHaveAttribute(
      'href',
      productPath,
    );
    const before = requests.length;
    await wait(10_000);
    expect(requests.length - before).toBe(2);
  });

  it.each([
    ['network', 'network-error' as const],
    ['server', fail(500)],
  ])('keeps the last answer through a %s failure', async (_name, failure) => {
    mockApi({ [statusPath]: [as('PENDING'), failure, as('APPROVED')] });
    renderApp(statusPath);
    await wait(0);
    await wait(2_000);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Processing your payment');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    await wait(2_000);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Payment approved');
  });

  it('offers Retry when the first load fails', async () => {
    const { requests } = mockApi({ [statusPath]: ['network-error', as('PENDING')] });
    const { container } = renderApp(statusPath);
    await wait(0);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent("couldn't load");
    await wait(10_000);
    expect(requests).toHaveLength(1);
    jest.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await heading('Processing your payment');
  });

  it.each([404, 400])('says the payment was not found on %i, and stops', async (code) => {
    const { requests } = mockApi({ [statusPath]: fail(code) });
    renderApp(statusPath);
    await wait(0);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Payment not found');
    expect(screen.getByRole('link', { name: 'Back to the store' })).toHaveAttribute('href', '/');
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    await wait(60_000);
    expect(requests).toHaveLength(1);
  });

  it('does not show the previous transaction while another one loads', async () => {
    mockApi({ [statusPath]: as('APPROVED'), [`/transactions/${otherId}`]: held().reply });
    const { router } = renderApp(statusPath);
    await wait(0);
    await act(() => router.navigate(`/transactions/${otherId}`));
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Loading your payment');
    expect(screen.queryByText('CC-TEST-1')).not.toBeInTheDocument();
  });
});

describe('final status', () => {
  it('says an approved payment was approved, and offers only the product', async () => {
    mockApi({ [statusPath]: as('APPROVED') });
    const { container } = renderApp(statusPath);
    expect(await heading('Payment approved')).toHaveFocus();
    expect(screen.getByText(/delivery is being prepared/)).toBeInTheDocument();
    const links = within(screen.getByRole('main')).getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Back to the product']);
    expect(await axe(container)).toHaveNoViolations();
  });

  it.each([
    ['DECLINED', 'Card declined'],
    ['ERROR', "The payment couldn't be completed"],
  ] as const)('offers to try again on %s, with the delivery filled in', async (status, title) => {
    saveCheckout(saved);
    mockApi({ [statusPath]: as(status), [productPath]: ok(detail(headphones)) });
    const { container, user, router } = renderApp(statusPath);
    await heading(title);
    expect(container).not.toHaveTextContent(/not (been )?charged|no charge/i);
    expect(screen.getByRole('link', { name: 'Back to the product' })).toBeInTheDocument();
    expect(await axe(container)).toHaveNoViolations();

    await user.click(screen.getByRole('link', { name: 'Try again' }));
    expect(router.state.location.pathname).toBe(`${productPath}/checkout`);
    expect(await screen.findByLabelText('City')).toHaveValue('Bogotá');
  });

  it('pays with a new key after a decline', async () => {
    saveCheckout({ ...saved, transactionId: null });
    const { requests } = mockApi({
      [productPath]: ok(detail(headphones)),
      '/acceptance': ok(acceptance),
      'POST /transactions': { status: 201, body: transaction },
      [statusPath]: as('DECLINED'),
    });
    const { user } = renderApp(`${productPath}/checkout`, {
      tokenize: () => Promise.resolve({ ok: true, token: 'tok' }),
    });
    const buy = async () => {
      await screen.findByRole('dialog', { name: 'Card and delivery' });
      const card = { 'Card number': '4242424242424242', Expiry: '1234', CVC: '987' };
      for (const [label, value] of Object.entries({ ...card, 'Name on card': 'Ana Gómez' })) {
        fireEvent.change(screen.getByLabelText(label), { target: { value } });
      }
      await user.click(screen.getByRole('button', { name: 'Continue' }));
      for (const box of await screen.findAllByRole('checkbox')) await user.click(box);
      await user.click(screen.getByRole('button', { name: /^Pay \$/ }));
      await heading('Card declined');
    };
    await buy();
    expect(screen.getByRole('button', { name: 'Stay on this page' })).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Try again' }));
    await buy();
    const keys = requests
      .filter(({ method }) => method === 'POST')
      .map(({ headers }) => headers.get('Idempotency-Key'));
    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(2);
  });
});

describe('return to the product', () => {
  beforeEach(() => jest.useFakeTimers());
  const message = () => screen.queryByText("You'll go back to the product in 10 seconds.");
  const stayButton = () => screen.queryByRole('button', { name: 'Stay on this page' });
  const arrive = async (state: unknown = { justPaid: true }) => {
    const app = renderApp('/');
    await act(() => app.router.navigate(statusPath, { state }));
    await wait(0);
    return app;
  };
  const answer = (...statuses: TransactionStatus[]) =>
    mockApi({
      '/products': ok([headphones]),
      [productPath]: ok(detail({ ...headphones, stock: 4 })),
      [statusPath]: statuses.map(as),
    });

  it.each(['APPROVED', 'DECLINED', 'ERROR'] as const)(
    'happens 10 seconds after %s, with the new stock',
    async (status) => {
      answer(status);
      const { router } = await arrive();
      expect(message()!.closest('[aria-live="polite"]')).not.toBeNull();
      await wait(9_500);
      expect(router.state.location.pathname).toBe(statusPath);
      await wait(600);
      expect(router.state.location.pathname).toBe(productPath);
      expect(router.state.historyAction).toBe('REPLACE');
      expect(screen.getByText('Only 4 left')).toBeInTheDocument();
    },
  );

  it('counts from the final status, not while pending', async () => {
    answer(...Array<TransactionStatus>(8).fill('PENDING'), 'APPROVED');
    const { router } = await arrive();
    await wait(12_000);
    expect(router.state.location.pathname).toBe(statusPath);
    expect(message()).not.toBeInTheDocument();
    await wait(4_000);
    expect(message()).toBeInTheDocument();
    await wait(8_500);
    expect(router.state.location.pathname).toBe(statusPath);
    await wait(2_000);
    expect(router.state.location.pathname).toBe(productPath);
  });

  it('is cancelled by Stay on this page, which keeps the focus', async () => {
    answer('APPROVED');
    const { router, container } = await arrive();
    jest.useRealTimers();
    expect(await axe(container)).toHaveNoViolations();
    jest.useFakeTimers();
    act(() => stayButton()!.focus());
    fireEvent.click(stayButton()!);
    expect(screen.getByRole('heading', { level: 1 })).toHaveFocus();
    expect(message()).not.toBeInTheDocument();
    expect(stayButton()).not.toBeInTheDocument();
    await wait(60_000);
    expect(router.state.location.pathname).toBe(statusPath);
  });

  it('does not move who pressed Stay before the 10 seconds', async () => {
    answer('DECLINED');
    const { router } = await arrive();
    await wait(5_000);
    fireEvent.click(stayButton()!);
    await wait(10_000);
    expect(router.state.location.pathname).toBe(statusPath);
  });

  it('does not move who pressed Try again', async () => {
    answer('DECLINED');
    const { router } = await arrive();
    fireEvent.click(screen.getByRole('link', { name: 'Try again' }));
    await wait(15_000);
    expect(router.state.location.pathname).toBe(`${productPath}/checkout`);
  });

  it('does not happen when the result is opened from a link', async () => {
    answer('APPROVED');
    const { router } = await arrive(null);
    expect(stayButton()).not.toBeInTheDocument();
    await wait(60_000);
    expect(router.state.location.pathname).toBe(statusPath);
  });
});

describe('saved details', () => {
  it('are cleared when the last payment is seen approved', async () => {
    saveCheckout(saved);
    mockApi({ [statusPath]: as('APPROVED') });
    renderApp(statusPath);
    await heading('Payment approved');
    expect(loadCheckout()).toEqual(initialCheckout);
    expect(JSON.stringify({ ...localStorage })).not.toMatch(/ana@example|3001234567|Calle 1/);
  });

  it('are kept when an older purchase is opened', async () => {
    saveCheckout({ ...saved, transactionId: otherId });
    mockApi({ [statusPath]: as('APPROVED') });
    renderApp(statusPath);
    await heading('Payment approved');
    expect(loadCheckout()).toEqual({ ...saved, transactionId: otherId });
  });
});

describe('stock', () => {
  const stock = (units: number) => ok(detail({ ...headphones, stock: units }));

  it('is the new one, with the old never shown first', async () => {
    const next = held();
    mockApi({ [productPath]: [stock(6), next.reply], [statusPath]: as('APPROVED') });
    const { router, user } = renderApp(productPath);
    await heading(headphones.name);
    await act(() => router.navigate(statusPath));
    await heading('Payment approved');

    await user.click(screen.getByRole('link', { name: 'Back to the product' }));
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    await act(async () => {
      next.settle(stock(5));
      await Promise.resolve();
    });
    expect(await screen.findByText('Only 5 left')).toBeInTheDocument();
  });

  it('can be bought again after a declined payment for the last unit', async () => {
    jest.useFakeTimers();
    mockApi({
      [statusPath]: [as('PENDING'), as('DECLINED')],
      [productPath]: [stock(0), stock(1)],
    });
    const { router } = renderApp(productPath);
    await wait(0);
    expect(screen.getByRole('button', { name: 'Pay with credit card' })).toBeDisabled();
    await act(() => router.navigate(statusPath));
    await wait(0);
    await wait(2_000);
    fireEvent.click(screen.getByRole('link', { name: 'Back to the product' }));
    expect(screen.queryByText('Sold out')).not.toBeInTheDocument();
    await wait(0);
    expect(screen.getByRole('button', { name: 'Pay with credit card' })).toBeEnabled();
  });
});
