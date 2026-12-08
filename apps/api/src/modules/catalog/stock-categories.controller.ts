import { stockCategoryInputSchema, stockCategoryListSchema, stockCategorySchema } from '@cz/contracts';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { StockCategoriesService } from './stock-categories.service.js';

class StockCategoryListDto extends createZodDto(stockCategoryListSchema) {}
class StockCategoryDto extends createZodDto(stockCategorySchema) {}
class StockCategoryInputDto extends createZodDto(stockCategoryInputSchema) {}

const MANAGE = { nav: ['categories'], can: 'manageMasters' } as const;

// Tally's stock categories as masters of their own, so the office sees what its books hold rather than the groups items sit under.
@ApiTags('catalog')
@Controller('stock-categories')
export class StockCategoriesController {
  constructor(private readonly stockCategories: StockCategoriesService) {}

  // The product form offers these names too, so it reads them the same way.
  @Access({ nav: ['categories', 'products'] })
  @Get()
  @ZodResponse({ status: 200, type: StockCategoryListDto })
  listStockCategories(@CurrentUser() user: AuthUser) {
    return this.stockCategories.list(user);
  }

  // A category added here is written into Tally by the connector; nothing is written while its company is switched off.
  @Access(MANAGE)
  @Post()
  @ZodResponse({ status: 201, type: StockCategoryDto })
  createStockCategory(@CurrentUser() user: AuthUser, @Body() body: StockCategoryInputDto) {
    return this.stockCategories.create(user, body);
  }

  @Access(MANAGE)
  @Put(':id')
  @ZodResponse({ status: 200, type: StockCategoryDto })
  updateStockCategory(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: StockCategoryInputDto) {
    return this.stockCategories.update(user, id, body);
  }

  @Access(MANAGE)
  @Delete(':id')
  @HttpCode(204)
  async deleteStockCategory(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    await this.stockCategories.remove(user, id);
  }
}
