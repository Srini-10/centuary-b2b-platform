import { Module } from '@nestjs/common';
import { CategoriesController } from './categories.controller.js';
import { CategoriesService } from './categories.service.js';
import { ProductsController } from './products.controller.js';
import { ProductsService } from './products.service.js';
import { ShopController } from './shop.controller.js';
import { StockCategoriesController } from './stock-categories.controller.js';
import { StockCategoriesService } from './stock-categories.service.js';

@Module({
  controllers: [CategoriesController, ProductsController, ShopController, StockCategoriesController],
  providers: [CategoriesService, ProductsService, StockCategoriesService],
})
export class CatalogModule {}
