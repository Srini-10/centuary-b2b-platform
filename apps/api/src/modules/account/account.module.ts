import { Module } from '@nestjs/common';
import { FiguresModule } from '../figures/figures.module.js';
import { OrdersModule } from '../orders/orders.module.js';
import { AccountController } from './account.controller.js';
import { AccountService } from './account.service.js';

@Module({ imports: [FiguresModule, OrdersModule], controllers: [AccountController], providers: [AccountService] })
export class AccountModule {}
