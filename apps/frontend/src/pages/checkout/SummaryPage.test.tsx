import { fireEvent, screen, within } from '@testing-library/react';
import { axe } from 'jest-axe';
import type { UserEvent } from '@testing-library/user-event';
import { acceptance, detail, headphones, money } from '../../test/fixtures';
import { fail, mockApi, ok } from '../../test/mockApi';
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
  mockApi({ [productPath]: ok(product), '/acceptance': ok(acceptance), ...routes });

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
    await user.click(screen.getByRole('button', { name: 'Pay with card' }));
    await fillCard(user);
    expect(await terms()).not.toBeChecked();
    expect(requests.filter(({ path }) => path === '/acceptance')).toHaveLength(2);
  });
});
