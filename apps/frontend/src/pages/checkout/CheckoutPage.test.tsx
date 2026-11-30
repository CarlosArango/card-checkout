import type { Middleware } from '@reduxjs/toolkit';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';
import { axe } from 'jest-axe';
import { baseApi } from '../../infrastructure/api/baseApi';
import type { TokenizeCard, TokenizeResult } from '../../infrastructure/payment-gateway/tokenizer';
import { CHECKOUT_KEY, loadCheckout } from '../../infrastructure/storage/checkoutStorage';
import { acceptance, detail, headphones, pourOver, weekender } from '../../test/fixtures';
import { mockApi, ok } from '../../test/mockApi';
import { renderApp } from '../../test/renderApp';
import { testCard, testDetails } from './testData';
import { cardValidators } from './validation/card';

const productPath = `/products/${headphones.id}`;
const checkoutPath = `${productPath}/checkout`;
const summaryPath = `${checkoutPath}/summary`;

const cardValues = {
  'Card number': '4242424242424242',
  Expiry: '1234',
  CVC: '987',
  'Name on card': 'Holder Person',
};
const deliveryValues = {
  Email: 'ana@example.com',
  'Full name': 'Ana Gómez',
  Phone: '3001234567',
  Address: 'Calle 1 # 2-3',
  City: 'Bogotá',
  'Department or region': 'Cundinamarca',
  'Postal code': '110111',
};

const TOKEN = 'tok_test_secret';
const field = (label: string) => screen.getByLabelText<HTMLInputElement>(label);
const continueButton = () => screen.getByRole('button', { name: 'Continue' });
const form = () => screen.findByRole('dialog', { name: 'Card and delivery' });
const summary = () => screen.findByRole('dialog', { name: 'Summary' });

const fill = (values: Record<string, string>) => {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(field(label), { target: { value } });
  }
};
const fillAll = () => fill({ ...cardValues, ...deliveryValues });

const succeed = () =>
  jest.fn<Promise<TokenizeResult>, Parameters<TokenizeCard>>(() =>
    Promise.resolve({ ok: true, token: TOKEN }),
  );

const deferred = () => {
  let resolve!: (result: TokenizeResult) => void;
  const promise = new Promise<TokenizeResult>((done) => (resolve = done));
  return {
    tokenize: jest.fn<Promise<TokenizeResult>, Parameters<TokenizeCard>>(() => promise),
    resolve,
  };
};

const open = async (tokenize: TokenizeCard = succeed(), middleware?: Middleware[]) => {
  const app = renderApp(checkoutPath, { tokenize, middleware });
  await form();
  return app;
};

const submitValid = async (user: UserEvent) => {
  fillAll();
  await user.click(continueButton());
};

beforeEach(() => {
  mockApi({
    [productPath]: ok(detail(headphones)),
    [`/products/${pourOver.id}`]: ok(detail(pourOver)),
    [`/products/${weekender.id}`]: ok(detail(weekender)),
    '/acceptance': ok(acceptance),
  });
});
afterEach(() => jest.restoreAllMocks());

describe('checkout over the product', () => {
  it('opens from Pay with credit card and closes back to the product with focus on the button', async () => {
    const { user, router } = renderApp(productPath);
    const pay = await screen.findByRole('button', { name: 'Pay with credit card' });
    await user.click(pay);

    expect(router.state.location.pathname).toBe(checkoutPath);
    expect(await form()).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(router.state.location.pathname).toBe(productPath);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay with credit card' })).toHaveFocus();
  });

  it('returns to the product when it is sold out', async () => {
    const { router } = renderApp(`/products/${weekender.id}/checkout`);
    await screen.findByRole('heading', { level: 1, name: weekender.name });
    await waitFor(() => expect(router.state.location.pathname).toBe(`/products/${weekender.id}`));
    expect(router.state.historyAction).toBe('REPLACE');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('form', () => {
  it('shows every field over the product, with one installment and no axe violations', async () => {
    await open();
    expect(
      screen.getByRole('heading', { level: 1, name: headphones.name, hidden: true }),
    ).toBeInTheDocument();
    for (const label of Object.keys({ ...cardValues, ...deliveryValues })) {
      expect(field(label)).toHaveValue('');
      expect(field(label)).toHaveAttribute('autocomplete');
    }
    for (const label of ['Card number', 'Expiry', 'CVC', 'Postal code']) {
      expect(field(label)).toHaveAttribute('inputmode', 'numeric');
    }
    expect(screen.getByRole('radio', { name: '1' })).toBeChecked();
    expect(await axe(screen.getByRole('dialog'))).toHaveNoViolations();
  });

  it.each([
    ['4', 'Visa'],
    ['51', 'Mastercard'],
    ['2720', 'Mastercard'],
    ['34', 'American Express'],
    ['36', 'Diners Club'],
    ['6', 'Card'],
  ])('shows the brand mark for %s', async (digits, name) => {
    const { user } = await open();
    await user.type(field('Card number'), digits);
    expect(screen.getByRole('img', { name })).toBeInTheDocument();
  });

  it('formats the card number and expiry while typing and pasting', async () => {
    const { user } = await open();
    await user.type(field('Card number'), '4242424242424242');
    await user.type(field('Expiry'), '1230');
    expect(field('Card number')).toHaveValue('4242 4242 4242 4242');
    expect(field('Expiry')).toHaveValue('12/30');

    await user.clear(field('Card number'));
    await user.click(field('Card number'));
    await user.paste('4242-4242-4242-4242');
    expect(field('Card number')).toHaveValue('4242 4242 4242 4242');

    await user.type(field('Expiry'), '{Backspace}{Backspace}{Backspace}');
    expect(field('Expiry')).toHaveValue('1');
  });

  it('shows an error on blur and clears it while the user fixes it', async () => {
    const { user } = await open();
    await user.type(field('Email'), 'ana');
    expect(field('Email')).not.toHaveAttribute('aria-invalid');
    await user.tab();
    expect(field('Email')).toHaveAccessibleDescription('Enter a valid email');
    await user.type(field('Email'), '@example.com');
    expect(field('Email')).toHaveFocus();
    expect(field('Email')).not.toHaveAttribute('aria-invalid');
  });

  it('keeps quiet while a valid field is edited again', async () => {
    const { user } = await open();
    await user.type(field('Email'), 'ana@example.com');
    await user.tab();
    await user.type(field('Email'), '@');
    expect(field('Email')).not.toHaveAttribute('aria-invalid');
  });

  it('focuses the first invalid field and does not tokenize an invalid form', async () => {
    const tokenize = succeed();
    const { user } = await open(tokenize);
    await user.click(continueButton());
    expect(field('Card number')).toHaveFocus();
    for (const input of screen.getAllByRole('textbox')) {
      expect(input).toHaveAttribute('aria-invalid', 'true');
    }
    expect(await axe(screen.getByRole('dialog'))).toHaveNoViolations();

    fill(cardValues);
    await user.click(continueButton());
    expect(field('Email')).toHaveFocus();
    expect(tokenize).not.toHaveBeenCalled();
  });
});

describe('guidance', () => {
  it('says the step, what comes next and how the card is kept', async () => {
    await open();
    expect(
      screen.getByText("Step 1 of 2. You'll see the total before you pay."),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Your card number and CVC never reach our servers.'),
    ).toBeInTheDocument();
  });

  it('groups the fields in three sections', async () => {
    await open();
    const labels = (name: string) =>
      within(screen.getByRole('group', { name }))
        .getAllByRole<HTMLInputElement>('textbox')
        .map((input) => input.labels![0]!.textContent);
    expect(labels('Card')).toEqual(['Card number', 'Expiry', 'CVC', 'Name on card']);
    expect(labels('Contact')).toEqual(['Email', 'Full name', 'Phone']);
    expect(labels('Delivery')).toEqual(['Address', 'City', 'Postal code', 'Department or region']);
  });

  it('gives a hint or an example where the format is not obvious', async () => {
    await open();
    expect(field('Card number')).toHaveAttribute('placeholder', '1234 1234 1234 1234');
    expect(field('Phone')).toHaveAttribute('placeholder', '300 123 4567');
    expect(field('Address')).toHaveAttribute('placeholder', 'Calle 10 # 5-20, apt 301');
    expect(field('Postal code')).toHaveAttribute('placeholder', '6 digits');
    expect(screen.getByRole('radiogroup', { name: 'Installments' })).toHaveAccessibleDescription(
      'Choose 1 to pay everything at once',
    );
  });

  it('tells where the CVC of the detected brand is', async () => {
    await open();
    fill({ 'Card number': '34' });
    expect(field('CVC')).toHaveAccessibleDescription('4 digits on the front');
    fill({ 'Card number': '4' });
    expect(field('CVC')).toHaveAccessibleDescription('3 digits on the back');
  });

  it('shows no error when a blank field loses focus', async () => {
    const { user } = await open();
    for (const label of Object.keys({ ...cardValues, ...deliveryValues })) {
      await user.click(field(label));
    }
    await user.type(field('City'), '  ');
    await user.tab();
    for (const input of screen.getAllByRole('textbox')) {
      expect(input).not.toHaveAttribute('aria-invalid');
    }
  });

  it('keeps an error already shown when the field is left blank', async () => {
    const { user } = await open();
    await user.type(field('Email'), 'ana');
    await user.tab();
    await user.clear(field('Email'));
    await user.tab();
    expect(field('Email')).toHaveAccessibleDescription('Enter your email');
  });

  it('counts the fields to fix from the first Continue until none is left', async () => {
    const { user } = await open();
    fillAll();
    fill({ Email: 'ana', 'Postal code': '' });
    await user.click(field('Email'));
    await user.tab();
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();

    await user.click(continueButton());
    expect(field('Email')).toHaveFocus();
    expect(status).toHaveTextContent(/^2 fields to fix$/);
    fill({ Email: 'ana@example.com' });
    expect(status).toHaveTextContent(/^1 field to fix$/);
    fill({ 'Postal code': '110111' });
    expect(status).toBeEmptyDOMElement();
  });

  it('counts card fields, and none that shows no error yet', async () => {
    const { user } = await open();
    fillAll();
    fill({ CVC: '1' });
    await user.click(continueButton());
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(/^1 field to fix$/);
    await user.type(field('Email'), '@');
    expect(status).toHaveTextContent(/^1 field to fix$/);
    await user.tab();
    expect(status).toHaveTextContent(/^2 fields to fix$/);
  });

  it('tells a missing value from a wrong one', async () => {
    const { user } = await open();
    await user.click(continueButton());
    expect(field('Postal code')).toHaveAccessibleDescription('Enter the postal code');
    fill({ 'Postal code': '1101' });
    expect(field('Postal code')).toHaveAccessibleDescription('The postal code has 6 digits');
  });

  it('focuses the first invalid field on screen', async () => {
    const { user } = await open();
    fillAll();
    fill({ 'Postal code': '', 'Department or region': '' });
    await user.click(continueButton());
    expect(field('Postal code')).toHaveFocus();
  });
});

describe('closing', () => {
  const scrim = () => document.querySelector('.bg-scrim')!;

  it('stays open with the card when the user presses outside', async () => {
    const { user, router } = await open();
    await user.type(field('Card number'), '4242');
    await user.click(scrim());
    expect(field('Card number')).toHaveValue('4242');
    expect(router.state.location.pathname).toBe(checkoutPath);
  });

  it('closes with Escape', async () => {
    const { user, router } = await open();
    await user.keyboard('{Escape}');
    await waitFor(() => expect(router.state.location.pathname).toBe(productPath));
  });
});

describe('submit', () => {
  it('tokenizes the card and opens the summary', async () => {
    const tokenize = succeed();
    const { user, router } = await open(tokenize);
    await submitValid(user);
    expect(await axe(await summary())).toHaveNoViolations();
    expect(router.state.location.pathname).toBe(summaryPath);
    expect(tokenize.mock.calls.map(([card]) => card)).toEqual([
      {
        number: '4242424242424242',
        cvc: '987',
        expMonth: '12',
        expYear: '34',
        holder: 'Holder Person',
      },
    ]);

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(router.state.location.pathname).toBe(productPath);
  });

  it('submits with Enter and saves the normalized details', async () => {
    const { user } = await open();
    fillAll();
    fill({ Phone: '(300) 123-4567', 'Postal code': '' });
    await user.click(screen.getByRole('radio', { name: '3' }));
    await user.type(field('Postal code'), ' 110111 ');
    // user-event ignores submit buttons outside the form, so this is what Enter does in a browser.
    field('Postal code').form!.requestSubmit();
    expect(field('Postal code')).toHaveFocus();
    await summary();
    expect(loadCheckout()).toEqual({
      details: {
        email: 'ana@example.com',
        fullName: 'Ana Gómez',
        phone: '3001234567',
        address: 'Calle 1 # 2-3',
        city: 'Bogotá',
        region: 'Cundinamarca',
        postalCode: '110111',
      },
      installments: 3,
      submitted: { productId: headphones.id, brand: 'VISA', last4: '4242' },
      attempt: null,
      transactionId: null,
    });
  });

  it('tokenizes only once while loading', async () => {
    const { tokenize, resolve } = deferred();
    const { user } = await open(tokenize);
    await submitValid(user);
    expect(continueButton()).toHaveAttribute('aria-busy', 'true');
    await user.click(continueButton());
    const element = field('Postal code').form!;
    fireEvent.submit(element);
    fireEvent.submit(element);
    expect(tokenize).toHaveBeenCalledTimes(1);
    resolve({ ok: true, token: TOKEN });
    await summary();
  });

  it('cancels when the dialog closes', async () => {
    const { tokenize, resolve } = deferred();
    const { user, router, store } = await open(tokenize);
    await submitValid(user);
    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(tokenize.mock.calls[0]![1].aborted).toBe(true);
    await act(async () => {
      resolve({ ok: true, token: TOKEN });
      await Promise.resolve();
    });
    expect(router.state.location.pathname).toBe(productPath);
    expect(store.getState().checkout.submitted).toBeNull();
  });

  it.each([
    ['rejected', 'Check the card details and try again.'],
    ['network', 'Check your connection and try again.'],
    ['unavailable', 'Something went wrong. Try again in a moment.'],
  ] as const)('keeps the form on a %s failure, and can retry', async (kind, message) => {
    const tokenize = succeed().mockResolvedValueOnce({ ok: false, kind });
    const { user } = await open(tokenize);
    await submitValid(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(message);
    expect(field('Card number')).toHaveValue('4242 4242 4242 4242');
    expect(field('City')).toHaveValue('Bogotá');

    await user.click(continueButton());
    await summary();
    expect(tokenize).toHaveBeenCalledTimes(2);
  });
});

describe('refresh', () => {
  const cardAgain = () => screen.queryByText('Enter your card again');

  it('restores the delivery fields and not the card', async () => {
    const { user, unmount } = await open();
    await user.type(field('Card number'), '4242');
    await user.type(field('Email'), 'ana@example.com');
    await user.type(field('City'), 'Cali');
    await user.tab();
    unmount();

    await open();
    expect(field('Email')).toHaveValue('ana@example.com');
    expect(field('City')).toHaveValue('Cali');
    expect(field('Card number')).toHaveValue('');
    expect(cardAgain()).not.toBeInTheDocument();
  });

  it('opens empty when the saved entry is corrupt', async () => {
    localStorage.setItem(CHECKOUT_KEY, '{"details":');
    await open();
    expect(field('Email')).toHaveValue('');
  });

  it('asks for the card again after a refresh on the summary', async () => {
    const { user, unmount } = await open();
    await submitValid(user);
    await summary();
    unmount();

    const { router } = renderApp(summaryPath);
    await form();
    expect(router.state.location.pathname).toBe(checkoutPath);
    expect(router.state.historyAction).toBe('REPLACE');
    expect(field('City')).toHaveValue('Bogotá');
    expect(field('Card number')).toHaveValue('');
    expect(cardAgain()).toBeInTheDocument();
  });

  it('opens the empty form from a direct link to the summary', async () => {
    const { router } = renderApp(summaryPath);
    await form();
    expect(router.state.location.pathname).toBe(checkoutPath);
    expect(cardAgain()).not.toBeInTheDocument();
  });

  it('keeps the delivery and discards the card and token for another product', async () => {
    const { user, router, store } = await open();
    await submitValid(user);
    await summary();

    await act(() => router.navigate(`/products/${pourOver.id}/checkout/summary`));
    await form();
    expect(router.state.location.pathname).toBe(`/products/${pourOver.id}/checkout`);
    expect(field('City')).toHaveValue('Bogotá');
    expect(cardAgain()).not.toBeInTheDocument();
    expect(store.getState().checkout.submitted).toBeNull();
  });

  it('keeps the summary open when the product sells out', async () => {
    mockApi({
      [productPath]: [ok(detail(headphones)), ok(detail({ ...headphones, stock: 0 }))],
      '/acceptance': ok(acceptance),
    });
    const { user, store } = await open();
    await submitValid(user);
    await summary();
    act(() => void store.dispatch(baseApi.util.invalidateTags(['Product'])));
    await screen.findByText('This product is sold out');
    expect(screen.getByRole('dialog', { name: 'Summary' })).toBeInTheDocument();
  });
});

describe('test data', () => {
  const fillButton = () => screen.getByRole('button', { name: 'Fill with test data' });
  const globals = globalThis as unknown as { __PAYMENT__: { kind: string } };
  const { __PAYMENT__: payment } = globals;
  afterEach(() => {
    globals.__PAYMENT__ = payment;
  });

  it('fills every field in one click, without submitting, and Continue opens the summary', async () => {
    const tokenize = succeed();
    const { user, store } = await open(tokenize);
    await user.click(screen.getByRole('radio', { name: '3' }));
    await user.click(fillButton());

    for (const input of screen.getAllByRole('textbox')) expect(input).not.toHaveValue('');
    await act(() => new Promise((done) => setTimeout(done, 20)));
    expect(tokenize).not.toHaveBeenCalled();
    expect(store.getState().checkout.installments).toBe(3);
    expect(await axe(screen.getByRole('dialog'))).toHaveNoViolations();

    await user.click(continueButton());
    await summary();
    expect(tokenize).toHaveBeenCalledTimes(1);
  });

  it('replaces what the fields hold and clears their errors', async () => {
    const { user } = await open();
    fill({ 'Card number': '1', Email: 'ana', CVC: '9' });
    await user.click(continueButton());
    await user.click(fillButton());
    expect(field('Email')).toHaveValue('customer@example.com');
    for (const input of screen.getAllByRole('textbox')) {
      expect(input).not.toHaveAttribute('aria-invalid');
    }
  });

  it('saves the delivery values and never the card', async () => {
    const actions: unknown[] = [];
    const record: Middleware = () => (next) => (action) => {
      actions.push(action);
      return next(action);
    };
    const { user, store } = await open(succeed(), [record]);
    await user.click(fillButton());
    expect(loadCheckout()?.details).toEqual(testDetails);

    const { number, expiry } = testCard(new Date());
    const places = JSON.stringify([
      store.getState(),
      actions,
      { ...localStorage },
      { ...sessionStorage },
    ]);
    for (const secret of [
      number,
      number.replaceAll(' ', ''),
      expiry,
      '"cvc"',
      '"123"',
      '"holder"',
    ]) {
      expect(places).not.toContain(secret);
    }
  });

  it.each(['sandbox', 'fake'])('is offered in %s mode', async (kind) => {
    globals.__PAYMENT__ = { kind };
    await open();
    expect(fillButton()).toBeInTheDocument();
  });

  it('is not offered in any other mode', async () => {
    globals.__PAYMENT__ = { kind: 'other' };
    await open();
    expect(screen.queryByRole('button', { name: 'Fill with test data' })).not.toBeInTheDocument();
  });

  it.each([new Date(2026, 0, 1), new Date(2026, 11, 31), new Date(2098, 11, 31)])(
    'has a valid card on %s',
    (now) => {
      for (const validate of Object.values(cardValidators)) {
        expect(validate(testCard(now), now)).toBeUndefined();
      }
    },
  );
});

describe('card data', () => {
  it('stays out of the store, actions, storage and history', async () => {
    const actions: unknown[] = [];
    const record: Middleware = () => (next) => (action) => {
      actions.push(action);
      return next(action);
    };
    const { user, router, store } = await open(succeed(), [record]);
    await user.type(field('Card number'), cardValues['Card number']);
    await user.type(field('Expiry'), cardValues.Expiry);
    await user.type(field('CVC'), cardValues.CVC);
    await user.type(field('Name on card'), cardValues['Name on card']);
    fill(deliveryValues);
    await user.click(continueButton());
    await summary();

    const places = JSON.stringify({
      state: store.getState(),
      actions,
      local: { ...localStorage },
      session: { ...sessionStorage },
      history: [window.history.state, router.state.location],
    });
    expect(actions).toContainEqual(expect.objectContaining({ type: 'checkout/submitted' }));
    expect(places).toContain('Bogotá');
    for (const secret of [
      '4242424242424242',
      '4242 4242',
      '12/34',
      '"987"',
      'Holder Person',
      TOKEN,
    ]) {
      expect(places).not.toContain(secret);
    }

    await act(() => router.navigate(-1));
    await form();
    expect(field('Card number')).toHaveValue('');
    await act(() => router.navigate(1));
    await form();
    expect(router.state.location.pathname).toBe(checkoutPath);
  });
});
