import {
  BadGatewayException,
  ConflictException,
  HttpException,
  InternalServerErrorException,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import type { ErrorResponse } from '@card-checkout/contracts';
import type { DomainError } from '../../shared/errors';
import type { Result } from '../../shared/result';

const notFound = (message: string, code: string): HttpException =>
  new NotFoundException({
    statusCode: 404,
    error: 'Not Found',
    message,
    code,
  } satisfies ErrorResponse);

const conflict = (message: string, code: string): HttpException =>
  new ConflictException({
    statusCode: 409,
    error: 'Conflict',
    message,
    code,
  } satisfies ErrorResponse);

export const toHttpException = (error: DomainError): HttpException => {
  switch (error.type) {
    case 'ProductNotFound':
      return notFound(`Product ${error.productId} not found`, error.type);
    case 'TransactionNotFound':
      return notFound(`Transaction ${error.transactionId} not found`, error.type);
    case 'CustomerNotFound':
      return notFound(`Customer ${error.customerId} not found`, error.type);
    case 'DeliveryNotFound':
      return notFound(`Delivery ${error.deliveryId} not found`, error.type);
    case 'InsufficientStock':
      return conflict(`Not enough stock for ${error.requested} unit(s)`, error.type);
    case 'InvalidStatusTransition':
      return conflict(`Cannot change status from ${error.from} to ${error.to}`, error.type);
    case 'EventRejected':
      return new UnauthorizedException({
        statusCode: 401,
        error: 'Unauthorized',
        message: 'The payment event is not genuine',
        code: error.type,
      } satisfies ErrorResponse);
    case 'GatewayError':
      return new BadGatewayException({
        statusCode: 502,
        error: 'Bad Gateway',
        message: 'The payment gateway is not available',
        code: error.type,
      } satisfies ErrorResponse);
    case 'IdempotencyKeyTaken':
      return new InternalServerErrorException();
  }
};

export const unwrap = <T>(result: Result<T, DomainError>): T => {
  if (!result.ok) throw toHttpException(result.error);
  return result.value;
};
