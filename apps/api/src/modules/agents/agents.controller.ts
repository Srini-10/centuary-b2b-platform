import {
  activeInputSchema,
  agentCompaniesInputSchema,
  agentCreatedSchema,
  agentDetailSchema,
  agentInputSchema,
  agentOptionListSchema,
  agentPageSchema,
  agentQuerySchema,
  agentSchema,
  credentialsSchema,
} from '@cz/contracts';
import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { AgentsService } from './agents.service.js';

class AgentPageDto extends createZodDto(agentPageSchema) {}
class AgentQueryDto extends createZodDto(agentQuerySchema) {}
class AgentDto extends createZodDto(agentSchema) {}
class AgentDetailDto extends createZodDto(agentDetailSchema) {}
class AgentInputDto extends createZodDto(agentInputSchema) {}
class AgentCreatedDto extends createZodDto(agentCreatedSchema) {}
class AgentOptionListDto extends createZodDto(agentOptionListSchema) {}
class CredentialsDto extends createZodDto(credentialsSchema) {}
class ActiveInputDto extends createZodDto(activeInputSchema) {}
class AgentCompaniesInputDto extends createZodDto(agentCompaniesInputSchema) {}

const MANAGE = { nav: ['agents'], can: 'manageMasters' } as const;

@ApiTags('agents')
@Controller('agents')
export class AgentsController {
  constructor(private readonly agents: AgentsService) {}

  @Access({ nav: ['agents'] })
  @Get()
  @ZodResponse({ status: 200, type: AgentPageDto })
  listAgents(@CurrentUser() user: AuthUser, @Query() query: AgentQueryDto) {
    return this.agents.list(query, user);
  }

  // Customer screens pick and filter by agent.
  @Access({ nav: ['agents', 'customers'] })
  @Get('options')
  @ZodResponse({ status: 200, type: AgentOptionListDto })
  listAgentOptions(@CurrentUser() user: AuthUser) {
    return this.agents.options(user);
  }

  @Access({ nav: ['agents'] })
  @Get(':id')
  @ZodResponse({ status: 200, type: AgentDetailDto })
  getAgent(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.agents.detail(id, user);
  }

  @Access(MANAGE)
  @Put(':id/companies')
  @ZodResponse({ status: 200, type: AgentDetailDto })
  setAgentCompanies(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: AgentCompaniesInputDto) {
    return this.agents.setCompanies(user, id, body);
  }

  @Access(MANAGE)
  @Post()
  @ZodResponse({ status: 201, type: AgentCreatedDto })
  createAgent(@CurrentUser() user: AuthUser, @Body() body: AgentInputDto) {
    return this.agents.create(user, body);
  }

  @Access(MANAGE)
  @Put(':id')
  @ZodResponse({ status: 200, type: AgentDto })
  updateAgent(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: AgentInputDto) {
    return this.agents.update(user, id, body);
  }

  @Access(MANAGE)
  @Post(':id/password-reset')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: CredentialsDto })
  resetAgentPassword(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.agents.resetPassword(user, id);
  }

  @Access(MANAGE)
  @Put(':id/active')
  @ZodResponse({ status: 200, type: AgentDto })
  setAgentActive(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ActiveInputDto) {
    return this.agents.setActive(user, id, body.active);
  }
}
