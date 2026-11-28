import type { ExecutionContext } from '@nestjs/common';
import { BadRequestException, createParamDecorator } from '@nestjs/common';
import type { ErrorResponse } from '@card-checkout/contracts';
import { isUUID } from 'class-validator';
import type { Request } from 'express';

export const IDEMPOTENCY_KEY_HEADER = 'Idempotency-Key';

export const IdempotencyKey = createParamDecorator((_: unknown, context: ExecutionContext) => {
  const key = context.switchToHttp().getRequest<Request>().header(IDEMPOTENCY_KEY_HEADER);
  if (!key || !isUUID(key)) {
    throw new BadRequestException({
      statusCode: 400,
      error: 'Bad Request',
      message: `${IDEMPOTENCY_KEY_HEADER} header must be a UUID`,
    } satisfies ErrorResponse);
  }
  return key;
});
