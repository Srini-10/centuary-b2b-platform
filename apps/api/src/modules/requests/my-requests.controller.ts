import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { MyRequestsDto, PricelistInputDto, PricelistRequestDto, SampleInputDto, SampleRequestDto } from './requests.dto.js';
import { RequestsService } from './requests.service.js';

const APP = { app: ['customer', 'agent'] } as const;

// Swatches and rate cards asked for from the apps, beside each other as on the prototype's screen.
@ApiTags('my-requests')
@Controller('me')
export class MyRequestsController {
  constructor(private readonly requests: RequestsService) {}

  @Access(APP)
  @Get('requests')
  @ZodResponse({ status: 200, type: MyRequestsDto })
  getMyRequests(@CurrentUser() user: AuthUser) {
    return this.requests.mine(user);
  }

  @Access(APP)
  @Post('samples')
  @ZodResponse({ status: 201, type: SampleRequestDto })
  requestSample(@CurrentUser() user: AuthUser, @Body() body: SampleInputDto) {
    return this.requests.requestSample(user, body);
  }

  @Access(APP)
  @Post('pricelists')
  @ZodResponse({ status: 201, type: PricelistRequestDto })
  requestPricelist(@CurrentUser() user: AuthUser, @Body() body: PricelistInputDto) {
    return this.requests.requestPricelist(user, body);
  }
}
