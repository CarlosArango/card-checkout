import type { FindOptionsWhere, ObjectLiteral, Repository } from 'typeorm';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isUuid = (value: string): boolean => UUID.test(value);

/** PostgreSQL rejects a malformed uuid instead of matching no rows, so treat it as not found. */
export const findByUuid = <T extends ObjectLiteral & { id: string }>(
  repository: Repository<T>,
  id: string,
): Promise<T | null> =>
  isUuid(id) ? repository.findOneBy({ id } as FindOptionsWhere<T>) : Promise.resolve(null);
