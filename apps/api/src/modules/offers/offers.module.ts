import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module.js';
import { OffersController } from './offers.controller.js';
import { OffersService } from './offers.service.js';

@Module({ imports: [SettingsModule], controllers: [OffersController], providers: [OffersService] })
export class OffersModule {}
