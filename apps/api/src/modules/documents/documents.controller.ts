import { idListSchema } from '@cz/contracts';
import { applyDecorators, Controller, Get, Header, Param, Query } from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { IdParam } from '../../common/http.js';
import { DocumentsService } from './documents.service.js';

class ProformaQueryDto extends createZodDto(z.object({ slipId: z.uuid().optional(), proformaId: z.uuid().optional() })) {}
class PricelistQueryDto extends createZodDto(z.object({ categoryIds: idListSchema.optional() })) {}

// Print-ready pages: the admin prints them, the app turns them into PDFs on the device.
const html = () => applyDecorators(Header('content-type', 'text/html; charset=utf-8'), ApiProduces('text/html'), ApiOkResponse({ schema: { type: 'string' } }));

@ApiTags('documents')
@Controller('documents')
export class DocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Access({ nav: ['requests', 'orders', 'customers'] })
  @Get('orders/:id')
  @html()
  getOrderForm(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.documents.orderForm(id, user);
  }

  @Access({ nav: ['orders', 'customers', 'packing', 'invoices'] })
  @Get('orders/:id/proforma')
  @html()
  getProforma(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Query() { slipId, proformaId }: ProformaQueryDto) {
    return this.documents.proforma(id, { slipId, proformaId }, user);
  }

  @Access({ nav: ['invoices', 'orders', 'customers', 'payments'] })
  @Get('invoices/:id')
  @html()
  getInvoiceDocument(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.documents.invoice(id, user);
  }

  @Access({ nav: ['packing', 'orders', 'customers'] })
  @Get('packing-slips/:id')
  @html()
  getPackingSlipDocument(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.documents.packingSlip(id, user);
  }

  @Access({ nav: ['packing', 'orders', 'customers'] })
  @Get('delivery-notes/:id')
  @html()
  getDeliveryNoteDocument(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.documents.deliveryNote(id, user);
  }

  @Access({ nav: ['pricelists'] })
  @Get('pricelist')
  @html()
  getPricelist(@CurrentUser() user: AuthUser, @Query() { categoryIds }: PricelistQueryDto) {
    return this.documents.pricelist(categoryIds ? categoryIds.split(',') : [], user);
  }
}

const APP = { app: ['customer', 'agent'] } as const;

@ApiTags('my-documents')
@Controller('me')
export class MyDocumentsController {
  constructor(private readonly documents: DocumentsService) {}

  @Access(APP)
  @Get('invoices/:id/document')
  @html()
  getMyInvoiceDocument(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.documents.myInvoice(user, id);
  }

  @Access(APP)
  @Get('proformas/:id/document')
  @html()
  getMyProformaDocument(
    @CurrentUser() user: AuthUser,
    @Param() { id }: IdParam,
    @Query() { slipId, proformaId }: ProformaQueryDto,
  ) {
    return this.documents.myProforma(user, id, { slipId, proformaId });
  }

  @Access(APP)
  @Get('pricelists/:id/document')
  @html()
  getMyPricelistDocument(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.documents.sentPricelist(user, id);
  }
}
