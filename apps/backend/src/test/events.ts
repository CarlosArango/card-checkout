import { createHash } from 'node:crypto';

export const EVENTS_SECRET = 'test_events_made_up';

type Data = { readonly transaction: Record<string, unknown> };

export type EventOptions = {
  readonly data?: Data;
  readonly properties?: readonly string[];
  readonly secret?: string;
  readonly overrides?: Record<string, unknown>;
};

const valueAt = (data: Data, path: string): unknown =>
  path.split('.').reduce<unknown>((value, name) => (value as Record<string, unknown>)[name], data);

/** An event signed with a made-up secret. Overrides are applied after signing. */
export const aSignedEvent = ({
  data = {
    transaction: {
      id: 'g1',
      status: 'APPROVED',
      amount_in_cents: 1150000,
      reference: 'ref-1',
      customer_email: 'ana@example.com',
    },
  },
  properties = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'],
  secret = EVENTS_SECRET,
  overrides = {},
}: EventOptions = {}) => {
  const timestamp = 1795824000;
  const values = properties.map((path) => String(valueAt(data, path))).join('');
  const checksum = createHash('sha256').update(`${values}${timestamp}${secret}`).digest('hex');
  return {
    event: 'transaction.updated',
    data,
    environment: 'test',
    signature: { properties, checksum },
    timestamp,
    sent_at: '2026-11-30T00:00:00.000Z',
    ...overrides,
  };
};
