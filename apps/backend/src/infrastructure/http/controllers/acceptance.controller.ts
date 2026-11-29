import { Controller, Get, Header } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { AcceptanceResponse } from '@card-checkout/contracts';
import { GetAcceptance } from '../../../application/use-cases/get-acceptance';
import { unwrap } from '../domain-error';
import { AcceptanceResponseDto, ErrorResponseDto } from '../dto/responses.dto';
import { toAcceptanceResponse } from '../presenters';

@ApiTags('acceptance')
@Controller('acceptance')
export class AcceptanceController {
  constructor(private readonly getAcceptance: GetAcceptance) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: 'Get the documents the customer accepts before paying' })
  @ApiOkResponse({ type: AcceptanceResponseDto })
  @ApiBadGatewayResponse({ type: ErrorResponseDto, description: 'The gateway failed' })
  async get(): Promise<AcceptanceResponse> {
    return toAcceptanceResponse(unwrap(await this.getAcceptance.execute()));
  }
}
