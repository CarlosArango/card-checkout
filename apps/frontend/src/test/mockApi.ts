export const API_URL = 'http://api.test/api/v1';

export type MockReply = { status: number; body?: unknown } | 'network-error';

/** A function is called when the request arrives, and may hold the reply back with a promise. */
type Route = MockReply | (() => MockReply | Promise<MockReply>);

export type MockRequest = { method: string; path: string; headers: Headers; body: unknown };

/** Stubs `fetch` under the API URL, keyed by path (`/products`, for GET) or `POST /transactions`. */
export function mockApi(routes: Record<string, Route | Route[]>) {
  const requests: MockRequest[] = [];
  const queues = new Map(
    Object.entries(routes).map(([path, reply]) => [
      path,
      Array.isArray(reply) ? [...reply] : [reply],
    ]),
  );

  const spy = jest.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const { method, headers } = input instanceof Request ? input : new Request(input, init);
    const signal = input instanceof Request ? input.signal : init?.signal;
    const url = input instanceof Request ? input.url : String(input);
    const path = url.startsWith(API_URL) ? url.slice(API_URL.length) : url;
    const body = typeof init?.body === 'string' ? (JSON.parse(init.body) as unknown) : undefined;
    requests.push({ method, path, headers, body });
    const queue = queues.get(method === 'GET' ? path : `${method} ${path}`);
    if (!queue?.length) throw new Error(`No mock for ${method} ${path}`);
    const route = queue.length > 1 ? queue.shift()! : queue[0]!;
    const reply =
      typeof route === 'function'
        ? await Promise.race([
            route(),
            new Promise<never>((_resolve, reject) => {
              signal?.addEventListener('abort', () =>
                reject(new DOMException('Aborted', 'AbortError')),
              );
            }),
          ])
        : route;
    if (reply === 'network-error') throw new TypeError('Failed to fetch');
    return new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
      status: reply.status,
      headers: { 'Content-Type': 'application/json' },
    });
  });
  return Object.assign(spy, { requests });
}

/** A reply that waits until the test settles it. */
export function held() {
  let settle!: (reply: MockReply) => void;
  const promise = new Promise<MockReply>((resolve) => (settle = resolve));
  return { reply: () => promise, settle };
}

export const ok = (body: unknown): MockReply => ({ status: 200, body });
export const fail = (status: number, code = 'Error'): MockReply => ({
  status,
  body: { statusCode: status, message: code, code },
});
