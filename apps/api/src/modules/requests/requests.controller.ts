import { Body, Controller, Get, HttpCode, Param, Post, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import {
  PricelistPageDto,
  PricelistQueryDto,
  PricelistRequestDto,
  PricelistStatusInputDto,
  SamplePageDto,
  SampleQueryDto,
  SampleRequestDto,
  SampleStatusInputDto,
} from './requests.dto.js';
import { RequestsService } from './requests.service.js';

// The office works sample and pricelist requests from their own menus.
@ApiTags('requests')
@Controller()
export class RequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Access({ nav: ['samples'] })
  @Get('samples')
  @ZodResponse({ status: 200, type: SamplePageDto })
  listSamples(@CurrentUser() user: AuthUser, @Query() query: SampleQueryDto) {
    return this.requests.samplePage(query, user);
  }

  @Access({ nav: ['samples'] })
  @Post('samples/:id/status')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: SampleRequestDto })
  setSampleStatus(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: SampleStatusInputDto) {
    return this.requests.setSampleStatus(user, id, body);
  }

  @Access({ nav: ['pricelists'] })
  @Get('pricelists')
  @ZodResponse({ status: 200, type: PricelistPageDto })
  listPricelists(@CurrentUser() user: AuthUser, @Query() query: PricelistQueryDto) {
    return this.requests.pricelistPage(query, user);
  }

  @Access({ nav: ['pricelists'] })
  @Post('pricelists/:id/status')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: PricelistRequestDto })
  setPricelistStatus(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: PricelistStatusInputDto) {
    return this.requests.setPricelistStatus(user, id, body);
  }
}
