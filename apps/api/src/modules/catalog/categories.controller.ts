import { categoryInputSchema, categoryListSchema, categorySchema } from '@cz/contracts';
import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { CategoriesService } from './categories.service.js';

class CategoryListDto extends createZodDto(categoryListSchema) {}
class CategoryDto extends createZodDto(categorySchema) {}
class CategoryInputDto extends createZodDto(categoryInputSchema) {}

const MANAGE = { nav: ['categories'], can: 'manageMasters' } as const;

@ApiTags('catalog')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  // The product screens need the category names too.
  @Access({ nav: ['categories', 'products'] })
  @Get()
  @ZodResponse({ status: 200, type: CategoryListDto })
  listCategories(@CurrentUser() user: AuthUser) {
    return this.categories.list(user);
  }

  @Access(MANAGE)
  @Post()
  @ZodResponse({ status: 201, type: CategoryDto })
  createCategory(@CurrentUser() user: AuthUser, @Body() body: CategoryInputDto) {
    return this.categories.create(user, body);
  }

  @Access(MANAGE)
  @Put(':id')
  @ZodResponse({ status: 200, type: CategoryDto })
  updateCategory(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: CategoryInputDto) {
    return this.categories.update(user, id, body);
  }

  @Access(MANAGE)
  @Delete(':id')
  @HttpCode(204)
  async deleteCategory(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    await this.categories.remove(user, id);
  }
}
