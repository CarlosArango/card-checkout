/** @jest-environment node */
import { exportSPKI, generateKeyPair, jwtDecrypt, type CryptoKey } from 'jose';
import { sandboxTokenizer } from './sandbox';

const card = {
  number: '4242424242424242',
  cvc: '987',
  expMonth: '08',
  expYear: '30',
  holder: 'Ana Gómez',
};
const apiUrl = 'https://sandbox.example.com/v1';
const tokenize = sandboxTokenizer({ apiUrl, publicKey: 'pub_test_example' });

type Reply = (init: RequestInit) => Response | Promise<Response>;
const json =
  (body: unknown, status = 200): Reply =>
  () =>
    Response.json(body, { status });
const text =
  (body: string): Reply =>
  () =>
    new Response(body);

const hang: Reply = ({ signal }) =>
  new Promise((_, reject) => signal!.addEventListener('abort', () => reject(new Error('aborted'))));

const hangingBody: Reply = ({ signal }) =>
  new Response(
    new ReadableStream({
      start: (stream) =>
        signal!.addEventListener('abort', () => stream.error(new Error('aborted'))),
    }),
  );

describe('sandboxTokenizer', () => {
  let privateKey: CryptoKey;
  let key: Reply;
  let fetchSpy: jest.SpyInstance<Promise<Response>, Parameters<typeof fetch>>;
  const consoles = (['log', 'info', 'warn', 'error', 'debug'] as const).map((name) =>
    jest.spyOn(console, name).mockImplementation(() => undefined),
  );

  beforeAll(async () => {
    const pair = await generateKeyPair('RSA-OAEP-256', { extractable: true });
    privateKey = pair.privateKey;
    key = json({ data: { publicKey: await exportSPKI(pair.publicKey) } });
  });

  const run = (keyReply: Reply, tokenReply: Reply, signal = new AbortController().signal) => {
    fetchSpy = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url, init) => {
      const reply = url === `${apiUrl}/tokens/cards` ? tokenReply : keyReply;
      return reply(init!);
    });
    return tokenize(card, signal);
  };

  afterEach(() => {
    for (const spy of consoles) expect(spy).not.toHaveBeenCalled();
    fetchSpy.mockRestore();
    jest.useRealTimers();
  });

  it('sends only the encrypted card and returns the token', async () => {
    const result = await run(key, json({ status: 'CREATED', data: { id: 'tok_test_1' } }, 201));
    expect(result).toEqual({ ok: true, token: 'tok_test_1' });

    expect(fetchSpy.mock.calls.map(([url]) => url)).toEqual([
      `${apiUrl}/tokens/keys/tokenization`,
      `${apiUrl}/tokens/cards`,
    ]);
    for (const [url, init] of fetchSpy.mock.calls) {
      expect(init?.headers).toMatchObject({ Authorization: 'Bearer pub_test_example' });
      expect(JSON.stringify([url, init])).not.toContain(card.number);
    }

    const init = fetchSpy.mock.calls[1]![1]!;
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body as string) as { payload: string };
    expect(Object.keys(body)).toEqual(['payload']);
    const { payload, protectedHeader } = await jwtDecrypt(body.payload, privateKey);
    expect(protectedHeader).toEqual({ alg: 'RSA-OAEP-256', enc: 'A256GCM' });
    expect(payload).toEqual({
      number: card.number,
      cvc: card.cvc,
      exp_month: '08',
      exp_year: '30',
      card_holder: card.holder,
    });
  });

  it('reports a rejected card without the answer', async () => {
    const result = await run(key, json({ error: { messages: { number: [card.number] } } }, 422));
    expect(result).toEqual({ ok: false, kind: 'rejected' });
  });

  it.each<[string, Reply]>([
    ['401', json({}, 401)],
    ['422', json({}, 422)],
    ['500', json({}, 500)],
    ['a body without a key', json({ data: {} })],
    ['null', json(null)],
    ['invalid JSON', text('<html>')],
    ['a key that cannot be used', json({ data: { publicKey: 'not a key' } })],
  ])('is unavailable when the key endpoint answers %s', async (_name, reply) => {
    expect(await run(reply, hang)).toEqual({ ok: false, kind: 'unavailable' });
  });

  it.each<[string, Reply]>([
    ['401', json({}, 401)],
    ['500', json({}, 500)],
    ['a body without a token', json({ data: {} })],
    ['invalid JSON', text('<html>')],
  ])('is unavailable when the token endpoint answers %s', async (_name, reply) => {
    expect(await run(key, reply)).toEqual({ ok: false, kind: 'unavailable' });
  });

  const offline: Reply = () => Promise.reject(new TypeError('Failed to fetch'));

  it('reports a network failure on either request', async () => {
    expect(await run(offline, hang)).toEqual({ ok: false, kind: 'network' });
    fetchSpy.mockRestore();
    expect(await run(key, offline)).toEqual({ ok: false, kind: 'network' });
  });

  it.each([
    ['answer', hang],
    ['body', hangingBody],
  ])('reports a network failure when the %s takes over 10 seconds', async (_name, reply) => {
    jest.useFakeTimers();
    const result = run(reply, hang);
    await jest.advanceTimersByTimeAsync(10_000);
    expect(await result).toEqual({ ok: false, kind: 'network' });
  });

  it('stops when the caller cancels, before or during the request', async () => {
    const controller = new AbortController();
    const result = run(hang, hang, controller.signal);
    controller.abort();
    expect(await result).toEqual({ ok: false, kind: 'network' });
    fetchSpy.mockRestore();

    const aborted: Reply = ({ signal }) => (signal!.aborted ? offline({}) : hang({}));
    expect(await run(aborted, hang, controller.signal)).toEqual({ ok: false, kind: 'network' });
  });
});
