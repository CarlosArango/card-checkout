import type { CreateTransactionRequest } from '@card-checkout/contracts';
import { fail, held, mockApi, type MockReply } from '../../../test/mockApi';
import { createTransaction } from './createTransaction';

const id = '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f98';
const key = '3f6c1a52-8b1e-4c7a-9d2e-5a1b7c3e9f99';
const TOKEN = 'tok_test_secret';

const contact = { fullName: 'Ana Gómez', phone: '3001234567' };
const request: CreateTransactionRequest = {
  productId: 'p1',
  quantity: 1,
  customer: { email: 'ana@example.com', ...contact },
  delivery: {
    recipientName: contact.fullName,
    phone: contact.phone,
    address: 'Calle 1 # 2-3',
    city: 'Bogotá',
    region: 'Cundinamarca',
    postalCode: '110111',
  },
  card: { token: TOKEN, brand: 'VISA', last4: '4242' },
  acceptanceToken: 'acc',
  personalDataAuthToken: 'auth',
  installments: 1,
};

const pay = () => createTransaction(request, key);

afterEach(() => {
  jest.useRealTimers();
  jest.restoreAllMocks();
});

describe('createTransaction', () => {
  it('sends the request with its key', async () => {
    const { requests } = mockApi({ 'POST /transactions': { status: 201, body: { id } } });
    expect(await pay()).toEqual({ kind: 'recorded', transactionId: id });
    expect(requests).toHaveLength(1);
    expect(requests[0]).toMatchObject({ method: 'POST', path: '/transactions', body: request });
    expect(requests[0]!.headers.get('Idempotency-Key')).toBe(key);
    expect(requests[0]!.headers.get('Content-Type')).toBe('application/json');
  });

  it.each<[string, MockReply, string]>([
    ['409 InsufficientStock', fail(409, 'InsufficientStock'), 'sold-out'],
    ['404 ProductNotFound', fail(404, 'ProductNotFound'), 'unavailable'],
    ['400', fail(400), 'invalid'],
    ['400 without a body', { status: 400 }, 'invalid'],
    ['another 409', fail(409, 'InvalidTransition'), 'unknown'],
    ['another 404', fail(404), 'unknown'],
    ['429', fail(429), 'unknown'],
    ['500', fail(500), 'unknown'],
    ['502 with the code of another status', fail(502, 'InsufficientStock'), 'unknown'],
    ['a network error', 'network-error', 'unknown'],
    ['201 without a body', { status: 201 }, 'unknown'],
    ['201 with null', { status: 201, body: null }, 'unknown'],
    ['201 with an id that is not a UUID', { status: 201, body: { id: '1' } }, 'unknown'],
    ['200 with a valid id', { status: 200, body: { id } }, 'unknown'],
  ])('answers for %s', async (_name, reply, kind) => {
    mockApi({ 'POST /transactions': reply });
    expect(await pay()).toEqual({ kind });
  });

  it('gives up after 20 seconds', async () => {
    jest.useFakeTimers();
    mockApi({ 'POST /transactions': held().reply });
    const settled = jest.fn();
    const result = pay().then(settled);
    await jest.advanceTimersByTimeAsync(19_999);
    expect(settled).not.toHaveBeenCalled();
    await jest.advanceTimersByTimeAsync(1);
    await result;
    expect(settled).toHaveBeenCalledWith({ kind: 'unknown' });
  });

  it('keeps the token out of its results and the console', async () => {
    const methods = ['log', 'info', 'warn', 'error', 'debug'] as const;
    const logs = methods.map((name) => jest.spyOn(console, name).mockImplementation());
    mockApi({
      'POST /transactions': [
        { status: 500, body: { message: TOKEN } },
        { status: 201, body: { id, token: TOKEN } },
        () => Promise.reject(new Error(TOKEN)),
      ],
    });
    const results = [await pay(), await pay(), await pay()];
    const output = JSON.stringify([results, logs.map((log) => log.mock.calls)]);
    expect(output).not.toContain(TOKEN);
  });
});
