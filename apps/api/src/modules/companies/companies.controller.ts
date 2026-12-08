import { Body, Controller, Get, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { CompanyDto, CompanyInputDto, CompanyListDto, SetOfflineSyncV2Dto } from './companies.dto.js';
import { CompaniesService } from './companies.service.js';

// Only Admin holds the companies menu; enabling a company or editing its letterhead is a master-data change.
const VIEW = { nav: ['companies'] } as const;
const SETUP = { nav: ['companies'], can: 'manageMasters' } as const;

@ApiTags('companies')
@Controller('companies')
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Access(VIEW)
  @Get()
  @ZodResponse({ status: 200, type: CompanyListDto })
  listCompanies() {
    return this.companies.list();
  }

  @Access(SETUP)
  @Put(':id')
  @ZodResponse({ status: 200, type: CompanyDto })
  saveCompany(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: CompanyInputDto) {
    return this.companies.update(user, id, body);
  }

  @Access(SETUP)
  @Put(':id/offline-sync-v2')
  setOfflineSyncV2(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: SetOfflineSyncV2Dto) {
    return this.companies.setOfflineSyncV2(user, id, body.enabled);
  }

  // Ask for the company's whole Tally book to be read again, from its first day; nothing is written into Tally.
  @Access(SETUP)
  @Post(':id/history')
  @ZodResponse({ status: 200, type: CompanyDto })
  reReadHistory(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.companies.reReadHistory(user, id);
  }
}
