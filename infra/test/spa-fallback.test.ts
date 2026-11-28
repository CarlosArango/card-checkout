import { runInNewContext } from 'node:vm';
import { SPA_FALLBACK_CODE } from '../lib/spa-fallback';

type Request = { uri: string };
const handler = runInNewContext(`${SPA_FALLBACK_CODE}; handler;`) as (event: {
  request: Request;
}) => Request;

describe('SPA fallback function', () => {
  it.each(['/', '/products/abc', '/products/abc/checkout', '/transactions/1'])(
    'serves index.html for the client route %s',
    (uri) => {
      expect(handler({ request: { uri } }).uri).toBe('/index.html');
    },
  );

  it.each(['/assets/index-abc.js', '/favicon.ico', '/index.html'])('leaves the file %s', (uri) => {
    expect(handler({ request: { uri } }).uri).toBe(uri);
  });
});
