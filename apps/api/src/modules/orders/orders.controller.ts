import { Body, Controller, Get, Headers, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiHeader, ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import {
  AdvanceInputDto,
  DirectOrderInputDto,
  DispatchInputDto,
  idempotencyKey,
  InvoiceCopyInputDto,
  OfflineOrderInputDto,
  OrderDetailDto,
  OrderLinesInputDto,
  OrderPageDto,
  OrderPlacedDto,
  OrderQueryDto,
  OrderReasonInputDto,
  OrderTagsInputDto,
  OrderVersionDto,
  PartialApprovalInputDto,
  PendingSummaryDto,
  PlaceOptionsDto,
  ProformaInputDto,
} from './orders.dto.js';
import { OrdersRepository } from './orders.repository.js';
import { OrdersService } from './orders.service.js';

const APPROVE = { nav: ['requests', 'orders'], can: 'approve' } as const;

// Every office role can open an order (the customer drawer links to it); each action needs its capability.
@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(
    private readonly orders: OrdersService,
    private readonly repository: OrdersRepository,
  ) {}

  @Access({ nav: ['requests', 'orders'] })
  @Get()
  @ZodResponse({ status: 200, type: OrderPageDto })
  listOrders(@CurrentUser() user: AuthUser, @Query() query: OrderQueryDto) {
    return this.repository.page(query, user);
  }

  @Access({ nav: ['requests', 'orders', 'dashboard'] })
  @Get('pending-summary')
  @ZodResponse({ status: 200, type: PendingSummaryDto })
  getPendingSummary(@CurrentUser() user: AuthUser) {
    return this.repository.pendingSummary(user);
  }

  @Access({ nav: ['requests', 'orders'], can: ['placeOrder', 'approve'] })
  @Get('new')
  @ZodResponse({ status: 200, type: PlaceOptionsDto })
  getPlaceOptions(@CurrentUser() user: AuthUser) {
    return this.orders.placeOptions(user);
  }

  @Access({ nav: ['orders'], can: 'placeOrder' })
  @Post()
  @ApiHeader({ name: 'idempotency-key', required: false })
  @ZodResponse({ status: 201, type: OrderPlacedDto })
  placeOrderForParty(@CurrentUser() user: AuthUser, @Body() body: DirectOrderInputDto, @Headers('idempotency-key') key?: string) {
    return this.orders.placeDirect(user, body, idempotencyKey(key));
  }

  @Access({ nav: ['orders'], can: 'placeOrder' })
  @Post('offline')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderPlacedDto })
  uploadOfflineOrder(@CurrentUser() user: AuthUser, @Body() body: OfflineOrderInputDto) {
    return this.orders.uploadOffline(user, body);
  }

  @Access({ nav: ['requests', 'orders', 'customers'] })
  @Get(':id')
  @ZodResponse({ status: 200, type: OrderDetailDto })
  getOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.orders.detail(user, id);
  }

  @Access(APPROVE)
  @Post(':id/approve')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  approveOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderVersionDto) {
    return this.orders.approve(user, id, body.version);
  }

  @Access(APPROVE)
  @Post(':id/partial-approve')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  partialApproveOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: PartialApprovalInputDto) {
    return this.orders.partialApprove(user, id, body);
  }

  @Access(APPROVE)
  @Post(':id/reject')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  rejectOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderReasonInputDto) {
    return this.orders.reject(user, id, body.version, body.reason);
  }

  @Access(APPROVE)
  @Post(':id/hold')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  holdOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderReasonInputDto) {
    return this.orders.hold(user, id, body.version, body.reason);
  }

  @Access(APPROVE)
  @Post(':id/resume')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  resumeOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderVersionDto) {
    return this.orders.resume(user, id, body.version);
  }

  @Access(APPROVE)
  @Post(':id/re-request')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  rerequestOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderVersionDto) {
    return this.orders.rerequest(user, id, body.version);
  }

  @Access({ nav: ['orders', 'customers', 'payments'], can: 'verifyPayment' })
  @Post(':id/close')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  closeOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderVersionDto) {
    return this.orders.close(user, id, body.version);
  }

  // Proformas, advances and invoice copies are raised from the order, reachable through the customer drawer too.
  @Access({ nav: ['orders', 'customers'], can: 'verifyPayment' })
  @Post(':id/proforma')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  raiseProforma(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ProformaInputDto) {
    return this.orders.raiseProforma(user, id, body);
  }

  @Access({ nav: ['orders', 'customers'], can: 'verifyPayment' })
  @Post(':id/advance')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  confirmAdvance(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: AdvanceInputDto) {
    return this.orders.confirmAdvance(user, id, body);
  }

  @Access({ nav: ['orders', 'customers'], can: ['dispatch', 'verifyPayment'] })
  @Post(':id/invoice-copies')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  generateInvoiceCopy(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: InvoiceCopyInputDto) {
    return this.orders.generateCopy(user, id, body);
  }

  @Access({ nav: ['orders'], can: 'dispatch' })
  @Post(':id/dispatch')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: OrderDetailDto })
  dispatchOrder(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: DispatchInputDto) {
    return this.orders.dispatch(user, id, body);
  }

  @Access({ nav: ['orders'], can: ['approve', 'dispatch'] })
  @Put(':id/tags')
  @ZodResponse({ status: 200, type: OrderDetailDto })
  setOrderTags(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderTagsInputDto) {
    return this.orders.setTags(user, id, body);
  }

  @Access(APPROVE)
  @Put(':id/lines')
  @ZodResponse({ status: 200, type: OrderDetailDto })
  editOrderLines(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OrderLinesInputDto) {
    return this.orders.editLines(user, id, body);
  }
}
