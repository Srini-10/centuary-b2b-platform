import { Module } from '@nestjs/common';
import { InvoicesModule } from '../invoices/invoices.module.js';
import { PackingModule } from '../packing/packing.module.js';
import { RequestsModule } from '../requests/requests.module.js';
import { DocumentsController, MyDocumentsController } from './documents.controller.js';
import { DocumentsService } from './documents.service.js';

@Module({ imports: [InvoicesModule, PackingModule, RequestsModule], controllers: [DocumentsController, MyDocumentsController], providers: [DocumentsService] })
export class DocumentsModule {}
