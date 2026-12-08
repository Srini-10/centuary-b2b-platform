import {
  activeInputSchema,
  credentialsSchema,
  customerCompaniesInputSchema,
  customerCreatedSchema,
  customerCreateSchema,
  customerDetailSchema,
  customerOptionListSchema,
  customerPageSchema,
  customerQuerySchema,
  customerSchema,
  customerTransferSchema,
} from '@cz/contracts';
import { istDate } from '@cz/domain';
import { Body, Controller, Get, HttpCode, Param, Post, Put, Query, Res } from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { CustomersService } from './customers.service.js';

class CustomerPageDto extends createZodDto(customerPageSchema) {}
class CustomerQueryDto extends createZodDto(customerQuerySchema) {}
class CustomerDto extends createZodDto(customerSchema) {}
class CustomerDetailDto extends createZodDto(customerDetailSchema) {}
class CustomerCreateDto extends createZodDto(customerCreateSchema) {}
class CustomerCreatedDto extends createZodDto(customerCreatedSchema) {}
class CustomerTransferDto extends createZodDto(customerTransferSchema) {}
class CustomerOptionListDto extends createZodDto(customerOptionListSchema) {}
class CredentialsDto extends createZodDto(credentialsSchema) {}
class ActiveInputDto extends createZodDto(activeInputSchema) {}
class CustomerCompaniesInputDto extends createZodDto(customerCompaniesInputSchema) {}

const MANAGE = { nav: ['customers'], can: 'manageMasters' } as const;

@ApiTags('customers')
@Controller('customers')
export class CustomersController {
  constructor(private readonly customers: CustomersService) {}

  @Access({ nav: ['customers'] })
  @Get()
  @ZodResponse({ status: 200, type: CustomerPageDto })
  listCustomers(@CurrentUser() user: AuthUser, @Query() query: CustomerQueryDto) {
    return this.customers.list(query, user);
  }

  @Access({ nav: ['customers'] })
  @Get('options')
  @ZodResponse({ status: 200, type: CustomerOptionListDto })
  listCustomerOptions(@CurrentUser() user: AuthUser) {
    return this.customers.options(user);
  }

  @Access({ nav: ['customers'] })
  @Get('export')
  @ApiProduces('text/csv')
  @ApiOkResponse({ description: 'The filtered list as CSV', content: { 'text/csv': { schema: { type: 'string' } } } })
  async exportCustomers(@CurrentUser() user: AuthUser, @Query() query: CustomerQueryDto, @Res({ passthrough: true }) reply: FastifyReply) {
    reply.header('content-type', 'text/csv; charset=utf-8').header('content-disposition', `attachment; filename="customers-${istDate(Date.now())}.csv"`);
    return this.customers.exportCsv(query, user);
  }

  @Access({ nav: ['customers'] })
  @Get(':id')
  @ZodResponse({ status: 200, type: CustomerDetailDto })
  getCustomer(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.customers.detail(id, user);
  }

  @Access(MANAGE)
  @Put(':id/companies')
  @ZodResponse({ status: 200, type: CustomerDetailDto })
  setCustomerCompanies(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: CustomerCompaniesInputDto) {
    return this.customers.setCompanies(user, id, body);
  }

  @Access(MANAGE)
  @Post()
  @ZodResponse({ status: 201, type: CustomerCreatedDto })
  createCustomer(@CurrentUser() user: AuthUser, @Body() body: CustomerCreateDto) {
    return this.customers.create(user, body);
  }

  // The party's name, GSTIN, phone and address are Tally's to hold; the platform has no route to rewrite them.

  @Access(MANAGE)
  @Post(':id/password-reset')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: CredentialsDto })
  resetCustomerPassword(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.customers.resetPassword(user, id);
  }

  @Access(MANAGE)
  @Put(':id/active')
  @ZodResponse({ status: 200, type: CustomerDto })
  setCustomerActive(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ActiveInputDto) {
    return this.customers.setActive(user, id, body.active);
  }

  @Access(MANAGE)
  @Put(':id/agent')
  @ZodResponse({ status: 200, type: CustomerDto })
  transferCustomer(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: CustomerTransferDto) {
    return this.customers.transfer(user, id, body.agentId);
  }
}
