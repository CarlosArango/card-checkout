import { ApiProperty } from '@nestjs/swagger';
import type {
  AcceptanceDocumentResponse,
  AcceptanceResponse,
  CustomerResponse,
  DeliveryResponse,
  DeliveryStatus,
  ErrorResponse,
  ProductDetailResponse,
  ProductResponse,
  TokenizationKeyResponse,
  TransactionResponse,
  TransactionStatus,
} from '@card-checkout/contracts';

export class ProductResponseDto implements ProductResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'Ceramic pour-over coffee set' }) name!: string;
  @ApiProperty() description!: string;
  @ApiProperty({ description: 'Unit price in COP cents', example: 14990000 }) priceInCents!: number;
  @ApiProperty({ example: 12 }) stock!: number;
  @ApiProperty({ example: '/images/products/pour-over-set.webp' }) imageUrl!: string;
}

export class ProductDetailResponseDto extends ProductResponseDto implements ProductDetailResponse {
  @ApiProperty({ description: 'COP cents', example: 250000 }) baseFeeInCents!: number;
  @ApiProperty({ description: 'COP cents', example: 800000 }) deliveryFeeInCents!: number;
  @ApiProperty({ description: 'Total to pay for one unit, in COP cents', example: 16040000 })
  totalInCents!: number;
}

export class AcceptanceDocumentResponseDto implements AcceptanceDocumentResponse {
  @ApiProperty({ example: 'acc_test_example' }) token!: string;
  @ApiProperty({ example: 'https://example.com/terms' }) url!: string;
}

export class AcceptanceResponseDto implements AcceptanceResponse {
  @ApiProperty() terms!: AcceptanceDocumentResponseDto;
  @ApiProperty() personalData!: AcceptanceDocumentResponseDto;
}

export class TokenizationKeyResponseDto implements TokenizationKeyResponse {
  @ApiProperty({ description: 'PEM, as the gateway sends it' }) publicKey!: string;
}

export class TransactionResponseDto implements TransactionResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() reference!: string;
  @ApiProperty({ enum: ['PENDING', 'APPROVED', 'DECLINED', 'ERROR'] }) status!: TransactionStatus;
  @ApiProperty({ format: 'uuid' }) productId!: string;
  @ApiProperty({ format: 'uuid' }) customerId!: string;
  @ApiProperty({ format: 'uuid' }) deliveryId!: string;
  @ApiProperty({ example: 1 }) quantity!: number;
  @ApiProperty({ description: 'COP cents' }) amountInCents!: number;
  @ApiProperty({ description: 'COP cents' }) baseFeeInCents!: number;
  @ApiProperty({ description: 'COP cents' }) deliveryFeeInCents!: number;
  @ApiProperty({ description: 'COP cents' }) totalInCents!: number;
  @ApiProperty({ example: 'VISA' }) cardBrand!: string;
  @ApiProperty({ example: '4242' }) cardLast4!: string;
}

export class CustomerResponseDto implements CustomerResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ example: 'ana@example.com' }) email!: string;
  @ApiProperty({ example: 'Ana Gómez' }) fullName!: string;
  @ApiProperty({ example: '3001234567' }) phone!: string;
}

export class DeliveryResponseDto implements DeliveryResponse {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) transactionId!: string;
  @ApiProperty({ format: 'uuid' }) customerId!: string;
  @ApiProperty() recipientName!: string;
  @ApiProperty() phone!: string;
  @ApiProperty() address!: string;
  @ApiProperty() city!: string;
  @ApiProperty() region!: string;
  @ApiProperty() postalCode!: string;
  @ApiProperty({ enum: ['PENDING', 'ASSIGNED', 'CANCELLED'] }) status!: DeliveryStatus;
}

export class ErrorResponseDto implements ErrorResponse {
  @ApiProperty({ example: 404 }) statusCode!: number;
  @ApiProperty({ example: 'Not Found' }) error!: string;
  @ApiProperty({ oneOf: [{ type: 'string' }, { type: 'array', items: { type: 'string' } }] })
  message!: string | string[];
  @ApiProperty({ required: false, example: 'ProductNotFound' }) code?: string;
}
