import { Module } from '@nestjs/common';
import { FiguresModule } from '../figures/figures.module.js';
import { CustomersController } from './customers.controller.js';
import { CustomersService } from './customers.service.js';

@Module({ imports: [FiguresModule], controllers: [CustomersController], providers: [CustomersService] })
export class CustomersModule {}
