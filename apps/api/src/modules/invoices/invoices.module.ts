import { Module } from '@nestjs/common';
import { FiguresModule } from '../figures/figures.module.js';
import { SettingsModule } from '../settings/settings.module.js';
import { InvoicesController } from './invoices.controller.js';
import { InvoicesService } from './invoices.service.js';
import { MyInvoicesController } from './my-invoices.controller.js';
import { MyInvoicesService } from './my-invoices.service.js';

@Module({
  imports: [SettingsModule, FiguresModule],
  controllers: [InvoicesController, MyInvoicesController],
  providers: [InvoicesService, MyInvoicesService],
  exports: [InvoicesService, MyInvoicesService],
})
export class InvoicesModule {}
