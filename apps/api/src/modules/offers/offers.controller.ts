import { Body, Controller, Delete, Get, HttpCode, Param, Post, Put } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { OfferActiveDto, OfferDto, OfferInputDto, OfferListDto, ReminderSettingsDto, ReminderSettingsInputDto } from './offers.dto.js';
import { OffersService } from './offers.service.js';

const OFFERS = { nav: ['offers'] } as const;

// Proforma offers and the payment-reminder settings share one screen.
@ApiTags('offers')
@Controller()
export class OffersController {
  constructor(private readonly offers: OffersService) {}

  @Access(OFFERS)
  @Get('offers')
  @ZodResponse({ status: 200, type: OfferListDto })
  async listOffers(@CurrentUser() user: AuthUser) {
    return { items: await this.offers.list(user) };
  }

  @Access(OFFERS)
  @Post('offers')
  @ZodResponse({ status: 201, type: OfferDto })
  createOffer(@CurrentUser() user: AuthUser, @Body() body: OfferInputDto) {
    return this.offers.create(user, body);
  }

  @Access(OFFERS)
  @Put('offers/:id')
  @ZodResponse({ status: 200, type: OfferDto })
  updateOffer(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OfferInputDto) {
    return this.offers.update(user, id, body);
  }

  @Access(OFFERS)
  @Put('offers/:id/active')
  @ZodResponse({ status: 200, type: OfferDto })
  setOfferActive(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: OfferActiveDto) {
    return this.offers.setActive(user, id, body.active);
  }

  @Access(OFFERS)
  @Delete('offers/:id')
  @HttpCode(204)
  deleteOffer(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.offers.remove(user, id);
  }

  @Access(OFFERS)
  @Get('settings/reminders')
  @ZodResponse({ status: 200, type: ReminderSettingsDto })
  getReminderSettings(@CurrentUser() user: AuthUser) {
    return this.offers.reminders(user);
  }

  @Access(OFFERS)
  @Put('settings/reminders')
  @ZodResponse({ status: 200, type: ReminderSettingsDto })
  setReminderSettings(@CurrentUser() user: AuthUser, @Body() body: ReminderSettingsInputDto) {
    return this.offers.setReminders(user, body);
  }
}
