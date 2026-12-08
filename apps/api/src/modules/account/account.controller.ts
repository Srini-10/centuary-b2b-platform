import { agentCustomerDetailSchema, agentCustomerListSchema, agentHomeSchema, agentProfileSchema, customerHomeSchema, customerProfileSchema } from '@cz/contracts';
import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { AccountService } from './account.service.js';

class CustomerProfileDto extends createZodDto(customerProfileSchema) {}
class AgentProfileDto extends createZodDto(agentProfileSchema) {}
class AgentCustomerListDto extends createZodDto(agentCustomerListSchema) {}
class AgentCustomerDetailDto extends createZodDto(agentCustomerDetailSchema) {}
class CustomerHomeDto extends createZodDto(customerHomeSchema) {}
class AgentHomeDto extends createZodDto(agentHomeSchema) {}

@ApiTags('account')
@Controller('me')
export class AccountController {
  constructor(private readonly account: AccountService) {}

  @Access({ app: ['customer'] })
  @Get('customer-home')
  @ZodResponse({ status: 200, type: CustomerHomeDto })
  getCustomerHome(@CurrentUser() user: AuthUser) {
    return this.account.customerHome(user);
  }

  @Access({ app: ['agent'] })
  @Get('agent-home')
  @ZodResponse({ status: 200, type: AgentHomeDto })
  getAgentHome(@CurrentUser() user: AuthUser) {
    return this.account.agentHome(user);
  }

  @Access({ app: ['customer'] })
  @Get('customer-profile')
  @ZodResponse({ status: 200, type: CustomerProfileDto })
  getCustomerProfile(@CurrentUser() user: AuthUser) {
    return this.account.customerProfile(user);
  }

  @Access({ app: ['agent'] })
  @Get('agent-profile')
  @ZodResponse({ status: 200, type: AgentProfileDto })
  getAgentProfile(@CurrentUser() user: AuthUser) {
    return this.account.agentProfile(user);
  }

  @Access({ app: ['agent'] })
  @Get('customers')
  @ZodResponse({ status: 200, type: AgentCustomerListDto })
  listMyCustomers(@CurrentUser() user: AuthUser) {
    return this.account.myCustomers(user);
  }

  @Access({ app: ['agent'] })
  @Get('customers/:id')
  @ZodResponse({ status: 200, type: AgentCustomerDetailDto })
  getMyCustomer(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.account.myCustomer(user, id);
  }
}
