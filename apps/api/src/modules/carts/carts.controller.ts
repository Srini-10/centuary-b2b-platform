import { Body, Controller, Delete, Get, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { CartDto, CartLineInputDto, CartLineQuantityDto, CartLineStepDto, CheckoutInputDto } from './carts.dto.js';
import { CartsService } from './carts.service.js';

const APP = { app: ['customer', 'agent'] } as const;

// One cart per app user, kept on the server: it follows them across devices and never shows to the next person to sign in.
@ApiTags('cart')
@Controller('cart')
export class CartsController {
  constructor(private readonly carts: CartsService) {}

  @Access(APP)
  @Get()
  @ZodResponse({ status: 200, type: CartDto })
  getCart(@CurrentUser() user: AuthUser) {
    return this.carts.get(user);
  }

  @Access(APP)
  @Post('lines')
  @ZodResponse({ status: 201, type: CartDto })
  addCartLine(@CurrentUser() user: AuthUser, @Body() body: CartLineInputDto) {
    return this.carts.addLine(user, body);
  }

  @Access(APP)
  @Put('lines/:id')
  @ZodResponse({ status: 200, type: CartDto })
  setCartLine(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: CartLineQuantityDto) {
    return this.carts.setLine(user, id, body);
  }

  @Access(APP)
  @Put('lines/:id/qty')
  @ZodResponse({ status: 200, type: CartDto })
  stepCartLine(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: CartLineStepDto) {
    return this.carts.stepLine(user, id, body.qty);
  }

  @Access(APP)
  @Delete('lines/:id')
  @ZodResponse({ status: 200, type: CartDto })
  removeCartLine(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.carts.removeLine(user, id);
  }

  @Access(APP)
  @Put('checkout')
  @ZodResponse({ status: 200, type: CartDto })
  setCheckout(@CurrentUser() user: AuthUser, @Body() body: CheckoutInputDto) {
    return this.carts.setCheckout(user, body);
  }
}
