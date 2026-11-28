import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { toUiError } from './uiError';

describe('toUiError', () => {
  const cases: Array<[FetchBaseQueryError, string]> = [
    [{ status: 'FETCH_ERROR', error: 'Failed to fetch' }, 'network'],
    [{ status: 'TIMEOUT_ERROR', error: 'Timed out' }, 'network'],
    [{ status: 404, data: {} }, 'not-found'],
    [{ status: 400, data: {} }, 'validation'],
    [{ status: 422, data: {} }, 'validation'],
    [{ status: 'PARSING_ERROR', originalStatus: 200, data: '', error: 'bad json' }, 'validation'],
    [{ status: 409, data: {} }, 'conflict'],
    [{ status: 502, data: {} }, 'gateway'],
    [{ status: 504, data: {} }, 'gateway'],
    [{ status: 500, data: {} }, 'server'],
    [{ status: 503, data: {} }, 'server'],
    [{ status: 'CUSTOM_ERROR', error: 'custom' }, 'server'],
  ];

  it.each(cases)('maps %j to %s', (error, kind) => {
    expect(toUiError(error)).toEqual({ kind });
  });

  it('maps a serialized error or a missing error to server', () => {
    expect(toUiError({ message: 'boom' })).toEqual({ kind: 'server' });
    expect(toUiError(undefined)).toEqual({ kind: 'server' });
  });
});
