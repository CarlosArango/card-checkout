import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { CustomerResponse } from '@card-checkout/contracts';
import { GetCustomer } from '../../../application/use-cases/get-customer';
import { unwrap } from '../domain-error';
import { CustomerResponseDto, ErrorResponseDto } from '../dto/responses.dto';
import { toCustomerResponse } from '../presenters';

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly getCustomer: GetCustomer) {}

  @Get(':id')
  @ApiOkResponse({ type: CustomerResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async get(@Param('id', ParseUUIDPipe) id: string): Promise<CustomerResponse> {
    return toCustomerResponse(unwrap(await this.getCustomer.execute(id)));
  }
}
