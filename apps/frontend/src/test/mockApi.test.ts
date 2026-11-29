import { API_URL, fail, held, mockApi, ok } from './mockApi';

describe('mockApi', () => {
  afterEach(() => jest.restoreAllMocks());

  it('answers stubbed routes through fetch', async () => {
    mockApi({ '/products': ok([{ id: '1' }]) });
    const response = await fetch(new Request(`${API_URL}/products`));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([{ id: '1' }]);
  });

  it('plays queued replies in order and repeats the last one', async () => {
    mockApi({ '/products': [fail(500), ok([])] });
    expect((await fetch(`${API_URL}/products`)).status).toBe(500);
    expect((await fetch(`${API_URL}/products`)).status).toBe(200);
    expect((await fetch(`${API_URL}/products`)).status).toBe(200);
  });

  it('fails like a network error, and rejects unknown routes', async () => {
    mockApi({ '/products': 'network-error' });
    await expect(fetch(`${API_URL}/products`)).rejects.toThrow('Failed to fetch');
    await expect(fetch(`${API_URL}/nope`)).rejects.toThrow('No mock for GET /nope');
  });

  it('tells methods apart and records the requests', async () => {
    const { requests } = mockApi({ 'POST /things': { status: 201 } });
    const body = JSON.stringify({ a: 1 });
    const init = { method: 'POST', headers: { 'X-Key': 'k' }, body };
    expect((await fetch(`${API_URL}/things`, init)).status).toBe(201);
    await expect(fetch(`${API_URL}/things`)).rejects.toThrow('No mock for GET /things');
    expect(requests[0]).toMatchObject({ method: 'POST', path: '/things', body: { a: 1 } });
    expect(requests[0]!.headers.get('X-Key')).toBe('k');
  });

  it('holds a reply back until it is settled or the request is aborted', async () => {
    const { reply, settle } = held();
    mockApi({ '/slow': reply });
    const controller = new AbortController();
    const aborted = fetch(`${API_URL}/slow`, { signal: controller.signal });
    controller.abort();
    await expect(aborted).rejects.toThrow('Aborted');
    const answered = fetch(`${API_URL}/slow`);
    settle(ok([]));
    expect((await answered).status).toBe(200);
  });
});
