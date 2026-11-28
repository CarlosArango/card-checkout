import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { ProductDetailResponse, ProductResponse } from '@card-checkout/contracts';
import { GetProduct } from '../../../application/use-cases/get-product';
import { ListProducts } from '../../../application/use-cases/list-products';
import { unwrap } from '../domain-error';
import {
  ErrorResponseDto,
  ProductDetailResponseDto,
  ProductResponseDto,
} from '../dto/responses.dto';
import { toProductDetailResponse, toProductResponse } from '../presenters';

@ApiTags('products')
@Controller('products')
export class ProductsController {
  constructor(
    private readonly listProducts: ListProducts,
    private readonly getProduct: GetProduct,
  ) {}

  @Get()
  @ApiOkResponse({ type: [ProductResponseDto] })
  async list(): Promise<ProductResponse[]> {
    return unwrap(await this.listProducts.execute()).map(toProductResponse);
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductDetailResponseDto, description: 'Product with the fees to pay' })
  @ApiBadRequestResponse({ type: ErrorResponseDto })
  @ApiNotFoundResponse({ type: ErrorResponseDto })
  async get(@Param('id', ParseUUIDPipe) id: string): Promise<ProductDetailResponse> {
    return toProductDetailResponse(unwrap(await this.getProduct.execute(id)));
  }
}
