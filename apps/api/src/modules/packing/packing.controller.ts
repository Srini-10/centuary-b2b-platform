import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { OrderVersionDto } from '../orders/orders.dto.js';
import { PackingSummaryDto, SlipCreateDto, SlipDraftDto, SlipDraftQueryDto, SlipDto, SlipPageDto, SlipQueryDto, SlipUpdateDto } from './packing.dto.js';
import { PackingService } from './packing.service.js';

// Slips open from the packing book or an order's detail; writing one takes the dispatch right.
const WRITE = { nav: ['packing', 'orders'], can: 'dispatch' } as const;

@ApiTags('packing')
@Controller('packing-slips')
export class PackingController {
  constructor(private readonly packing: PackingService) {}

  @Access({ nav: ['packing'] })
  @Get()
  @ZodResponse({ status: 200, type: SlipPageDto })
  listSlips(@CurrentUser() user: AuthUser, @Query() query: SlipQueryDto) {
    return this.packing.page(query, user);
  }

  @Access({ nav: ['packing'] })
  @Get('summary')
  @ZodResponse({ status: 200, type: PackingSummaryDto })
  getPackingSummary(@CurrentUser() user: AuthUser) {
    return this.packing.summary(user);
  }

  @Access(WRITE)
  @Get('new')
  @ZodResponse({ status: 200, type: SlipDraftDto })
  getSlipDraft(@CurrentUser() user: AuthUser, @Query() { orderId }: SlipDraftQueryDto) {
    return this.packing.draft(orderId, user);
  }

  @Access({ nav: ['packing', 'requests', 'orders', 'customers'] })
  @Get(':id')
  @ZodResponse({ status: 200, type: SlipDto })
  getSlip(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.packing.get(id, user);
  }

  @Access(WRITE)
  @Post()
  @ZodResponse({ status: 201, type: SlipDto })
  createSlip(@CurrentUser() user: AuthUser, @Body() body: SlipCreateDto) {
    return this.packing.create(user, body);
  }

  @Access(WRITE)
  @Put(':id')
  @ZodResponse({ status: 200, type: SlipDto })
  updateSlip(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: SlipUpdateDto) {
    return this.packing.update(user, id, body);
  }

  @Access(WRITE)
  @Post(':id/complete')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: SlipDto })
  completeSlip(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderVersionDto) {
    return this.packing.complete(user, id, body.version);
  }

  @Access(WRITE)
  @Delete(':id')
  @HttpCode(204)
  deleteSlip(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.packing.remove(user, id);
  }
}
