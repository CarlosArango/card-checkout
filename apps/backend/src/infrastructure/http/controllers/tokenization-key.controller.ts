import { Controller, Get, Header } from '@nestjs/common';
import { ApiBadGatewayResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { TokenizationKeyResponse } from '@card-checkout/contracts';
import { GetTokenizationKey } from '../../../application/use-cases/get-tokenization-key';
import { unwrap } from '../domain-error';
import { ErrorResponseDto, TokenizationKeyResponseDto } from '../dto/responses.dto';

@ApiTags('tokenization-key')
@Controller('tokenization-key')
export class TokenizationKeyController {
  constructor(private readonly getTokenizationKey: GetTokenizationKey) {}

  @Get()
  @Header('Cache-Control', 'no-store')
  @ApiOperation({ summary: "Get the gateway's public key, with which the browser encrypts a card" })
  @ApiOkResponse({ type: TokenizationKeyResponseDto })
  @ApiBadGatewayResponse({ type: ErrorResponseDto, description: 'The gateway failed, or is fake' })
  async get(): Promise<TokenizationKeyResponse> {
    return { publicKey: unwrap(await this.getTokenizationKey.execute()) };
  }
}
