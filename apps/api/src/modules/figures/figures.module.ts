import { Module } from '@nestjs/common';
import { SettingsModule } from '../settings/settings.module.js';
import { FiguresService } from './figures.service.js';

@Module({ imports: [SettingsModule], providers: [FiguresService], exports: [FiguresService] })
export class FiguresModule {}
