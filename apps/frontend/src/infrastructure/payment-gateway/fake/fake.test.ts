import { makeTokenizer } from '..';

const card = {
  number: '4242424242424242',
  cvc: '123',
  expMonth: '12',
  expYear: '30',
  holder: 'Ana',
};
const { signal } = new AbortController();

describe('tokenizer selection', () => {
  it('builds tokens the fake gateway accepts, without requests', async () => {
    const fetchSpy = jest.spyOn(globalThis, 'fetch');
    const result = await makeTokenizer({ kind: 'fake' })(card, signal);
    const token = result.ok ? result.token : '';
    expect(/^tok_fake_(\d{4})_\S+$/.exec(token)?.[1]).toBe('4242');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  const sandbox = {
    kind: 'sandbox',
    apiUrl: 'https://sandbox.example.com/v1',
    publicKey: 'pub_test_x',
  } as const;

  it('uses the sandbox tokenizer with its settings', async () => {
    const tokenize = jest.fn().mockResolvedValue({ ok: true, token: 'tok_test_1' });
    const sandboxTokenizer = jest.fn().mockReturnValue(tokenize);
    const result = await makeTokenizer(sandbox, () => Promise.resolve({ sandboxTokenizer }))(
      card,
      signal,
    );
    expect(result).toEqual({ ok: true, token: 'tok_test_1' });
    expect(sandboxTokenizer).toHaveBeenCalledWith(sandbox);
    expect(tokenize).toHaveBeenCalledWith(card, signal);
  });

  it('reports a network failure when the sandbox code cannot be loaded', async () => {
    const tokenize = makeTokenizer(sandbox, () => Promise.reject(new Error('chunk failed')));
    expect(await tokenize(card, signal)).toEqual({ ok: false, kind: 'network' });
  });
});
