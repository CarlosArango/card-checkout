import type { SerializedError } from '@reduxjs/toolkit';
import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';

export type UiErrorKind =
  'network' | 'not-found' | 'validation' | 'conflict' | 'server' | 'gateway';

export type UiError = { kind: UiErrorKind };

const byStatus: Partial<Record<number | string, UiErrorKind>> = {
  FETCH_ERROR: 'network',
  TIMEOUT_ERROR: 'network',
  PARSING_ERROR: 'validation',
  400: 'validation',
  404: 'not-found',
  409: 'conflict',
  422: 'validation',
  502: 'gateway',
  504: 'gateway',
};

export function toUiError(error: FetchBaseQueryError | SerializedError | undefined): UiError {
  const status = error && 'status' in error ? error.status : undefined;
  return { kind: (status !== undefined && byStatus[status]) || 'server' };
}
