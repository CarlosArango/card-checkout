import { err, flatMap, isErr, isOk, map, mapErr, ok } from './result';

describe('Result', () => {
  it('builds ok and err values', () => {
    expect(ok(1)).toEqual({ ok: true, value: 1 });
    expect(err('boom')).toEqual({ ok: false, error: 'boom' });
  });

  it('narrows with isOk and isErr', () => {
    expect(isOk(ok(1))).toBe(true);
    expect(isOk(err('x'))).toBe(false);
    expect(isErr(err('x'))).toBe(true);
    expect(isErr(ok(1))).toBe(false);
  });

  it('map transforms ok and passes err through', () => {
    expect(map(ok(2), (n) => n * 3)).toEqual(ok(6));
    const failed = err('x');
    expect(map(failed, (n: number) => n * 3)).toBe(failed);
  });

  it('flatMap chains ok, short-circuits err, and can fail', () => {
    const half = (n: number) => (n % 2 === 0 ? ok(n / 2) : err('odd'));
    expect(flatMap(ok(4), half)).toEqual(ok(2));
    expect(flatMap(ok(3), half)).toEqual(err('odd'));
    const failed = err('first');
    expect(flatMap(failed, half)).toBe(failed);
  });

  it('mapErr transforms err and passes ok through', () => {
    expect(mapErr(err('x'), (e) => `${e}!`)).toEqual(err('x!'));
    const passed = ok(1);
    expect(mapErr(passed, (e: string) => `${e}!`)).toBe(passed);
  });
});
