import type { ArgumentsHost, ExceptionFilter } from '@nestjs/common';
import { BadRequestException, Catch } from '@nestjs/common';
import type { ErrorResponse } from '@card-checkout/contracts';
import type { Response } from 'express';

/** JSON parse errors quote part of the body, which may hold the card token, so answer with a fixed message. */
@Catch(BadRequestException)
export class InvalidJsonFilter implements ExceptionFilter {
  catch(exception: BadRequestException, host: ArgumentsHost): void {
    const body =
      exception.cause instanceof SyntaxError
        ? ({
            statusCode: 400,
            error: 'Bad Request',
            message: 'Request body is not valid JSON',
          } satisfies ErrorResponse)
        : exception.getResponse();
    host.switchToHttp().getResponse<Response>().status(400).json(body);
  }
}
