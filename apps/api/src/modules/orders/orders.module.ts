import { Module } from '@nestjs/common';
import { CartsModule } from '../carts/carts.module.js';
import { MyOrdersController } from './my-orders.controller.js';
import { OrderReviewController } from './order-review.controller.js';
import { OrderReviewService } from './order-review.service.js';
import { OrdersController } from './orders.controller.js';
import { OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';
import { NotificationsModule } from '../notifications/notifications.module.js';

@Module({
  imports: [CartsModule, NotificationsModule],
  controllers: [OrdersController, MyOrdersController, OrderReviewController],
  providers: [OrdersService, OrdersRepository, OrderReviewService],
  exports: [OrdersRepository, OrderReviewService],
})
export class OrdersModule {}
