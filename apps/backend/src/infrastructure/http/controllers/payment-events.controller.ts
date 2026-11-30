import { Body, Controller, HttpCode, Logger, Post } from '@nestjs/common';
import {
  ApiBadGatewayResponse,
  ApiBadRequestResponse,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { HandlePaymentEvent } from '../../../application/use-cases/handle-payment-event';
import { unwrap } from '../domain-error';
import { ErrorResponseDto } from '../dto/responses.dto';

@ApiTags('payment-events')
@Controller('payment-events')
export class PaymentEventsController {
  private readonly logger = new Logger(PaymentEventsController.name);

  constructor(private readonly handleEvent: HandlePaymentEvent) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Receive a payment event from the gateway',
    description: 'Called by the gateway, which sends the event again unless the answer is 200.',
  })
  @ApiBody({
    description: 'The event as the gateway signs it',
    schema: { type: 'object', additionalProperties: true },
  })
  @ApiOkResponse({ description: 'Received; the body is empty' })
  @ApiBadRequestResponse({ type: ErrorResponseDto, description: 'The body is not JSON' })
  @ApiUnauthorizedResponse({ type: ErrorResponseDto, description: 'The event is not genuine' })
  @ApiBadGatewayResponse({ type: ErrorResponseDto, description: 'The gateway failed' })
  async receive(@Body() event: unknown): Promise<void> {
    const outcome = unwrap(await this.handleEvent.execute(event));
    if (outcome.type === 'mismatched') {
      this.logger.warn(`Payment event does not match transaction ${outcome.transactionId}`);
    }
  }
}
