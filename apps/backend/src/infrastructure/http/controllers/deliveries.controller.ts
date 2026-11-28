import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { DeliveryResponse } from '@card-checkout/contracts';
import { GetDelivery } from '../../../application/use-cases/get-delivery';
import { unwrap } from '../domain-error';
import { DeliveryResponseDto, ErrorResponseDto } from '../dto/responses.dto';
import { toDeliveryResponse } from '../presenters';

@ApiTags('deliveries')
@Controller('deliveries')
export class DeliveriesController {
  constructor(private readonly getDelivery: GetDelivery) {}

  @Get(':id')
  @ApiOkResponse({ type: DeliveryResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async get(@Param('id', ParseUUIDPipe) id: string): Promise<DeliveryResponse> {
    return toDeliveryResponse(unwrap(await this.getDelivery.execute(id)));
  }
}
