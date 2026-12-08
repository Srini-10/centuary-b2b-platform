import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import {
  AgentOutstandingDto,
  MyInvoiceDetailDto,
  MyInvoicesDto,
  ProformaDetailDto,
  ProformaDetailQueryDto,
  ProformaPageDto,
  ProformaQueryDto,
} from './invoices.dto.js';
import { MyInvoicesService } from './my-invoices.service.js';

const APP = { app: ['customer', 'agent'] } as const;

@ApiTags('my-invoices')
@Controller('me')
export class MyInvoicesController {
  constructor(private readonly invoices: MyInvoicesService) {}

  @Access(APP)
  @Get('invoices')
  @ZodResponse({ status: 200, type: MyInvoicesDto })
  listMyInvoices(@CurrentUser() user: AuthUser) {
    return this.invoices.list(user);
  }

  @Access(APP)
  @Get('invoices/:id')
  @ZodResponse({ status: 200, type: MyInvoiceDetailDto })
  getMyInvoice(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.invoices.detail(user, id);
  }

  @Access(APP)
  @Get('proformas')
  @ZodResponse({ status: 200, type: ProformaPageDto })
  listMyProformas(@CurrentUser() user: AuthUser, @Query() query: ProformaQueryDto) {
    return this.invoices.proformas(user, query);
  }

  @Access(APP)
  @Get('proformas/:id')
  @ZodResponse({ status: 200, type: ProformaDetailDto })
  getMyProforma(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParam,
    @Query() query: ProformaDetailQueryDto,
  ) {
    return this.invoices.proformaDetail(user, id, { slipId: query.slipId, proformaId: query.proformaId });
  }

  @Access({ app: ['agent'] })
  @Get('outstanding')
  @ZodResponse({ status: 200, type: AgentOutstandingDto })
  getMyOutstanding(@CurrentUser() user: AuthUser) {
    return this.invoices.agentOutstanding(user);
  }
}
