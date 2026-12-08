import { Module } from '@nestjs/common';
import { FiguresModule } from '../figures/figures.module.js';
import { DashboardController } from './dashboard.controller.js';
import { DashboardService } from './dashboard.service.js';

@Module({ imports: [FiguresModule], controllers: [DashboardController], providers: [DashboardService] })
export class DashboardModule {}
