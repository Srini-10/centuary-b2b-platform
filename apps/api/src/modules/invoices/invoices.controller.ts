import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import {
  InvoiceDetailDto,
  InvoiceEditInputDto,
  InvoiceHeadInputDto,
  InvoicePageDto,
  InvoiceQueryDto,
  InvoiceVersionDto,
  PaymentInputDto,
  PaymentsOverviewDto,
  PaymentsQueryDto,
  ProformaDetailDto,
  ProformaDetailQueryDto,
  ProformaPageDto,
  ProformaQueryDto,
} from './invoices.dto.js';
import { InvoicesService } from './invoices.service.js';

// An invoice opens from the book, its order or the customer drawer; money on it moves only with the payment right.
const OPEN = { nav: ['invoices', 'orders', 'customers', 'payments'] } as const;
const MONEY = { nav: ['invoices', 'orders', 'customers', 'payments'], can: 'verifyPayment' } as const;

@ApiTags('invoices')
@Controller()
export class InvoicesController {
  constructor(private readonly invoices: InvoicesService) {}

  @Access({ nav: ['invoices'] })
  @Get('invoices')
  @ZodResponse({ status: 200, type: InvoicePageDto })
  listInvoices(@CurrentUser() user: AuthUser, @Query() query: InvoiceQueryDto) {
    return this.invoices.page(query, user);
  }

  @Access({ nav: ['invoices'] })
  @Get('invoices/proformas')
  @ZodResponse({ status: 200, type: ProformaPageDto })
  listProformas(@CurrentUser() user: AuthUser, @Query() query: ProformaQueryDto) {
    return this.invoices.proformaPage(query, user);
  }

  @Access(OPEN)
  @Get('invoices/proformas/:id')
  @ZodResponse({ status: 200, type: ProformaDetailDto })
  getProformaDetail(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Query() query: ProformaDetailQueryDto) {
    return this.invoices.proformaDetail(id, { slipId: query.slipId, proformaId: query.proformaId }, user);
  }

  @Access(OPEN)
  @Get('invoices/:id')
  @ZodResponse({ status: 200, type: InvoiceDetailDto })
  getInvoice(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.invoices.get(id, user);
  }

  @Access({ ...OPEN, can: ['verifyPayment', 'dispatch'] })
  @Put('invoices/:id/head')
  @ZodResponse({ status: 200, type: InvoiceDetailDto })
  setInvoiceHead(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: InvoiceHeadInputDto) {
    return this.invoices.setHead(user, id, body);
  }

  @Access(MONEY)
  @Put('invoices/:id')
  @ZodResponse({ status: 200, type: InvoiceDetailDto })
  editInvoice(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: InvoiceEditInputDto) {
    return this.invoices.edit(user, id, body);
  }

  @Access(MONEY)
  @Post('invoices/:id/payments')
  @ZodResponse({ status: 201, type: InvoiceDetailDto })
  recordPayment(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: PaymentInputDto) {
    return this.invoices.recordPayment(user, id, body);
  }

  @Access(MONEY)
  @Post('invoices/:id/verify')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: InvoiceDetailDto })
  verifyPayment(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: InvoiceVersionDto) {
    return this.invoices.verify(user, id, body.version);
  }

  @Access(MONEY)
  @Post('invoices/:id/close')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: InvoiceDetailDto })
  closeInvoice(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: InvoiceVersionDto) {
    return this.invoices.close(user, id, body.version);
  }

  @Access({ nav: ['payments'] })
  @Get('payments')
  @ZodResponse({ status: 200, type: PaymentsOverviewDto })
  getPayments(@CurrentUser() user: AuthUser, @Query() query: PaymentsQueryDto) {
    return this.invoices.overview(query, user);
  }
}
