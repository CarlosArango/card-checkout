import { API_URL, fail, mockApi, ok } from './mockApi';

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
});
