import { auditListSchema } from '@cz/contracts';
import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../auth/decorators.js';
import { type AuthUser, companyOf } from '../auth/tokens.service.js';
import { AuditService } from './audit.service.js';

class AuditListDto extends createZodDto(auditListSchema) {}

@ApiTags('audit')
@Controller('audit')
export class AuditController {
  constructor(private readonly audit: AuditService) {}

  @Access({ nav: ['audit'] })
  @Get()
  @ZodResponse({ status: 200, type: AuditListDto })
  listAuditLogs(@CurrentUser() user: AuthUser) {
    return this.audit.latest(companyOf(user));
  }
}
