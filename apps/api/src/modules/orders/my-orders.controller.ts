import { Body, Controller, Get, Headers, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { CartDto } from '../carts/carts.dto.js';
import { idempotencyKey, MyOrderPageDto, MyOrderQueryDto, OrderDetailDto, OrderPlacedDto, OrderVersionDto } from './orders.dto.js';
import { OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';

const APP = { app: ['customer', 'agent'] } as const;

// The apps' own orders: a customer's, or those of an agent's customers.
@ApiTags('my-orders')
@Controller('me/orders')
export class MyOrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly repository: OrdersRepository,
  ) {}

  @Access(APP)
  @Get()
  @ZodResponse({ status: 200, type: MyOrderPageDto })
  listMyOrders(@CurrentUser() user: AuthUser, @Query() query: MyOrderQueryDto) {
    return this.repository.myPage(user, query);
  }

  @Access(APP)
  @Post()
  @ApiHeader({ name: 'idempotency-key', required: false })
  @ZodResponse({ status: 201, type: OrderPlacedDto })
  placeOrder(@CurrentUser() user: AuthUser, @Headers('idempotency-key') key?: string) {
    return this.orders.placeFromCart(user, idempotencyKey(key));
  }

  @Access(APP)
  @Get(':id')
  @ZodResponse({ status: 200, type: OrderDetailDto })
  getMyOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.orders.myDetail(user, id);
  }

  @Access({ app: ['customer'] })
  @Post(':id/cancel')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  cancelOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderVersionDto) {
    return this.orders.cancel(user, id, body.version);
  }

  @Access({ app: ['customer'] })
  @Post(':id/withdraw')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: CartDto })
  withdrawOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderVersionDto) {
    return this.orders.withdraw(user, id, body.version);
  }
}
