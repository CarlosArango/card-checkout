import { createHash, timingSafeEqual } from 'node:crypto';

const SHA256_HEX = /^[0-9a-f]{64}$/;

/** Own properties only, so a name in the event can't reach the prototype chain. */
export const field = (value: unknown, name: string): unknown =>
  typeof value === 'object' && value !== null && Object.hasOwn(value, name)
    ? (value as Record<string, unknown>)[name]
    : undefined;

const isSignable = (value: unknown): value is string | number | boolean =>
  ['string', 'number', 'boolean'].includes(typeof value);

const signedValue = (data: unknown, path: unknown): unknown =>
  typeof path === 'string' ? path.split('.').reduce(field, data) : undefined;

/**
 * The properties a genuine event signs, or undefined if its checksum doesn't prove it genuine: the
 * SHA-256 of the values at those properties of its data, its timestamp and the events secret.
 */
export const genuineProperties = (
  event: unknown,
  eventsSecret: string,
): readonly unknown[] | undefined => {
  const signature = field(event, 'signature');
  const properties = field(signature, 'properties');
  const checksum = field(signature, 'checksum');
  const timestamp = field(event, 'timestamp');
  if (!Array.isArray(properties) || properties.length === 0) return;
  if (typeof checksum !== 'string' || !Number.isSafeInteger(timestamp)) return;
  const given = checksum.toLowerCase();
  if (!SHA256_HEX.test(given)) return;

  const values = properties.map((path) => signedValue(field(event, 'data'), path));
  if (!values.every(isSignable)) return;
  const expected = createHash('sha256')
    .update(`${values.join('')}${String(timestamp)}${eventsSecret}`)
    .digest();
  return timingSafeEqual(expected, Buffer.from(given, 'hex')) ? properties : undefined;
};
