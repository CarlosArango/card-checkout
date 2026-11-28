import { Body, Controller, Get, HttpCode, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { TransactionResponse } from '@card-checkout/contracts';
import { CreateAndPayTransaction } from '../../../application/use-cases/create-and-pay-transaction';
import { SyncTransactionStatus } from '../../../application/use-cases/sync-transaction-status';
import { unwrap } from '../domain-error';
import { CreateTransactionDto } from '../dto/create-transaction.dto';
import { ErrorResponseDto, TransactionResponseDto } from '../dto/responses.dto';
import { IDEMPOTENCY_KEY_HEADER, IdempotencyKey } from '../idempotency-key.decorator';
import { toTransactionResponse } from '../presenters';

@ApiTags('transactions')
@Controller('transactions')
export class TransactionsController {
  constructor(
    private readonly createAndPay: CreateAndPayTransaction,
    private readonly syncStatus: SyncTransactionStatus,
  ) {}

  @Post()
  @HttpCode(201)
  @ApiOperation({
    summary: 'Record the purchase as pending, charge the card and return the result',
    description: 'A retry with the same Idempotency-Key returns the existing transaction.',
  })
  @ApiHeader({
    name: IDEMPOTENCY_KEY_HEADER,
    required: true,
    description: 'UUID chosen by the client',
  })
  @ApiCreatedResponse({ type: TransactionResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto, description: 'Unknown product' })
  @ApiConflictResponse({ type: ErrorResponseDto, description: 'Not enough stock' })
  async create(
    @IdempotencyKey() idempotencyKey: string,
    @Body() body: CreateTransactionDto,
  ): Promise<TransactionResponse> {
    const result = await this.createAndPay.execute({
      idempotencyKey,
      productId: body.productId,
      quantity: body.quantity,
      customer: body.customer,
      delivery: body.delivery,
      card: body.card,
      acceptanceToken: body.acceptanceToken,
      personalDataAuthToken: body.personalDataAuthToken,
      installments: body.installments,
    });
    return toTransactionResponse(unwrap(result));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a transaction, syncing its status with the gateway while pending' })
  @ApiOkResponse({ type: TransactionResponseDto })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async get(@Param('id', ParseUUIDPipe) id: string): Promise<TransactionResponse> {
    return toTransactionResponse(unwrap(await this.syncStatus.execute(id)));
  }
}
