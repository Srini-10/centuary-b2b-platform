import { catalogSchema } from '@cz/contracts';
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { ProductsService } from './products.service.js';

class CatalogDto extends createZodDto(catalogSchema) {}

@ApiTags('shop')
@Controller('catalog')
export class ShopController {
  constructor(private readonly products: ProductsService) {}

  @Access({ app: ['customer', 'agent'] })
  @Get()
  @ZodResponse({ status: 200, type: CatalogDto })
  getCatalog(@CurrentUser() user: AuthUser) {
    return this.products.catalog(user);
  }
}
