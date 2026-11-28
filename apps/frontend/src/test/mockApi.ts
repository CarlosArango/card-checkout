export const API_URL = 'http://api.test/api/v1';

export type MockReply = { status: number; body?: unknown } | 'network-error';

/** Stubs `fetch` for GET requests under the API URL, keyed by path such as `/products`. */
export function mockApi(routes: Record<string, MockReply | MockReply[]>) {
  const queues = new Map(
    Object.entries(routes).map(([path, reply]) => [
      path,
      Array.isArray(reply) ? [...reply] : [reply],
    ]),
  );

  return jest.spyOn(globalThis, 'fetch').mockImplementation((input) => {
    const url = input instanceof Request ? input.url : String(input);
    const path = url.startsWith(API_URL) ? url.slice(API_URL.length) : url;
    const queue = queues.get(path);
    if (!queue?.length) return Promise.reject(new Error(`No mock for GET ${path}`));
    const reply = queue.length > 1 ? queue.shift()! : queue[0]!;
    if (reply === 'network-error') return Promise.reject(new TypeError('Failed to fetch'));
    return Promise.resolve(
      new Response(reply.body === undefined ? null : JSON.stringify(reply.body), {
        status: reply.status,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
  });
}

export const ok = (body: unknown): MockReply => ({ status: 200, body });
export const fail = (status: number, code = 'Error'): MockReply => ({
  status,
  body: { statusCode: status, message: code, code },
});
