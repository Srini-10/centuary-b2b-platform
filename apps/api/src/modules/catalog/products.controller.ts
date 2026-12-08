import {
  activeInputSchema,
  imageUploadInputSchema,
  imageUploadSchema,
  productCategoryInputSchema,
  productInputSchema,
  productPageSchema,
  productQuerySchema,
  productSchema,
  productTallyListsSchema,
} from '@cz/contracts';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { ProductsService } from './products.service.js';

class ProductPageDto extends createZodDto(productPageSchema) {}
class ProductQueryDto extends createZodDto(productQuerySchema) {}
class ProductDto extends createZodDto(productSchema) {}
class ProductTallyListsDto extends createZodDto(productTallyListsSchema) {}
class ProductInputDto extends createZodDto(productInputSchema) {}
class ProductCategoryInputDto extends createZodDto(productCategoryInputSchema) {}
class ActiveInputDto extends createZodDto(activeInputSchema) {}
class ImageUploadInputDto extends createZodDto(imageUploadInputSchema) {}
class ImageUploadDto extends createZodDto(imageUploadSchema) {}

const MANAGE = { nav: ['products'], can: 'manageMasters' } as const;

@ApiTags('catalog')
@Controller('products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Access({ nav: ['products'] })
  @Get()
  @ZodResponse({ status: 200, type: ProductPageDto })
  listProducts(@CurrentUser() user: AuthUser, @Query() query: ProductQueryDto) {
    return this.products.list(query, user);
  }

  // The stock categories Tally holds for the company the office is working in, for the product form's Category dropdown.
  @Access({ nav: ['products'] })
  @Get('tally-lists')
  @ZodResponse({ status: 200, type: ProductTallyListsDto })
  getProductTallyLists(@CurrentUser() user: AuthUser) {
    return this.products.tallyLists(user);
  }

  @Access({ nav: ['products'] })
  @Get(':id')
  @ZodResponse({ status: 200, type: ProductDto })
  getProduct(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.products.get(id, user);
  }

  @Access(MANAGE)
  @Post()
  @ZodResponse({ status: 201, type: ProductDto })
  createProduct(@CurrentUser() user: AuthUser, @Body() body: ProductInputDto) {
    return this.products.create(user, body);
  }

  @Access(MANAGE)
  @Post('image-uploads')
  @ZodResponse({ status: 201, type: ImageUploadDto })
  createProductImageUpload(@Body() body: ImageUploadInputDto) {
    return this.products.imageUpload(body);
  }

  @Access(MANAGE)
  @Put(':id')
  @ZodResponse({ status: 200, type: ProductDto })
  updateProduct(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ProductInputDto) {
    return this.products.update(user, id, body);
  }

  @Access(MANAGE)
  @Put(':id/active')
  @ZodResponse({ status: 200, type: ProductDto })
  setProductActive(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ActiveInputDto) {
    return this.products.setActive(user, id, body.active);
  }

  // Mapping products happens in the category form.
  @Access({ nav: ['categories'], can: 'manageMasters' })
  @Put(':id/category')
  @ZodResponse({ status: 200, type: ProductDto })
  setProductCategory(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ProductCategoryInputDto) {
    return this.products.setCategory(user, id, body.categoryId);
  }

  @Access(MANAGE)
  @Delete(':id')
  @HttpCode(204)
  async deleteProduct(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    await this.products.remove(user, id);
  }
}
