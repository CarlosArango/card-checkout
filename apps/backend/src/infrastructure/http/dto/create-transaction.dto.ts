import { ApiProperty } from '@nestjs/swagger';
import type {
  CardBrand,
  CardInput,
  CreateTransactionRequest,
  CustomerDetails,
  DeliveryAddress,
} from '@card-checkout/contracts';
import { Transform, Type } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export const CARD_BRANDS: readonly CardBrand[] = ['VISA', 'MASTERCARD', 'AMEX', 'DINERS', 'OTHER'];

const Text = (maxLength = 200): PropertyDecorator => {
  const decorators = [IsString(), IsNotEmpty(), MaxLength(maxLength)];
  return (target, key) => decorators.forEach((decorate) => decorate(target, key));
};

const normalizeEmail = ({ value }: { value: unknown }): unknown =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class CustomerDto implements CustomerDetails {
  @ApiProperty({ example: 'ana@example.com', description: 'Trimmed and lowercased' })
  @Transform(normalizeEmail)
  @IsEmail()
  @MaxLength(254)
  email!: string;

  @ApiProperty({ example: 'Ana Gómez' })
  @Text(120)
  fullName!: string;

  @ApiProperty({ example: '3001234567' })
  @Matches(/^\+?\d{7,15}$/)
  phone!: string;
}

export class DeliveryDto implements DeliveryAddress {
  @ApiProperty({ example: 'Ana Gómez' }) @Text() recipientName!: string;
  @ApiProperty({ example: '3001234567' }) @Matches(/^\+?\d{7,15}$/) phone!: string;
  @ApiProperty({ example: 'Calle 1 # 2-3' }) @Text() address!: string;
  @ApiProperty({ example: 'Bogotá' }) @Text() city!: string;
  @ApiProperty({ example: 'Cundinamarca' }) @Text() region!: string;
  @ApiProperty({ example: '110111' }) @Matches(/^\d{6}$/) postalCode!: string;
}

export class CardDto implements CardInput {
  @ApiProperty({
    example: 'tok_test_example',
    description: 'Gateway card token. Only forwarded to the gateway; never stored or returned.',
  })
  @Text(512)
  token!: string;

  @ApiProperty({ enum: CARD_BRANDS, example: 'VISA' })
  @IsIn(CARD_BRANDS)
  brand!: CardBrand;

  @ApiProperty({ example: '4242' })
  @Matches(/^\d{4}$/)
  last4!: string;
}

export class CreateTransactionDto implements CreateTransactionRequest {
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  productId!: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 1, description: 'One unit per purchase' })
  @IsInt()
  @Min(1)
  @Max(1)
  quantity!: number;

  @ApiProperty({ type: CustomerDto })
  @IsObject()
  @ValidateNested()
  @Type(() => CustomerDto)
  customer!: CustomerDto;

  @ApiProperty({ type: DeliveryDto })
  @IsObject()
  @ValidateNested()
  @Type(() => DeliveryDto)
  delivery!: DeliveryDto;

  @ApiProperty({ type: CardDto })
  @IsObject()
  @ValidateNested()
  @Type(() => CardDto)
  card!: CardDto;

  @ApiProperty({ example: 'acc_test_example', description: 'Gateway terms-acceptance token' })
  @Text(512)
  acceptanceToken!: string;

  @ApiProperty({
    example: 'auth_test_example',
    description: 'Gateway personal-data authorization token',
  })
  @Text(512)
  personalDataAuthToken!: string;

  @ApiProperty({ example: 1, minimum: 1, maximum: 36 })
  @IsInt()
  @Min(1)
  @Max(36)
  installments!: number;
}
