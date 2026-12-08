import { Body, Controller, Get, HttpCode, Param, Post, Put, Query } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ZodResponse } from 'nestjs-zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import { type AuthUser, companyOf } from '../../common/auth/tokens.service.js';
import { AppError } from '../../common/errors/app-error.js';
import { IdParam } from '../../common/http.js';
import {
  ManualInvoiceInputDto,
  PdfUploadDto,
  RegisterConnectorDto,
  IssueConnectorTokenDto,
  RevokeConnectorDto,
  TallyCommandDto,
  TallyKeyDto,
  TallyPartyListDto,
  TallyPartyQueryDto,
  TallyResolveInputDto,
  ConfirmBrakeInputDto,
  TallySettingsInputDto,
  TallySyncDto,
  TallyViewDto,
  UpdateTallyKeyInputDto,
} from './tally.dto.js';
import { TallyMastersService } from './tally-masters.service.js';
import { TallyService } from './tally.service.js';

// Admin and Finance watch the sync and fix what failed; only Admin changes the connection or its key.
const TALLY = { nav: ['tally'] } as const;
const SETUP = { nav: ['tally'], can: 'manageMasters' } as const;
// An invoice typed in from its PDF belongs to finance, from the Tally screen or the order.
const MANUAL = { nav: ['tally', 'orders', 'customers'], can: 'verifyPayment' } as const;

@ApiTags('tally')
@Controller('tally')
export class TallyController {
  constructor(
    private readonly tally: TallyService,
    private readonly masters: TallyMastersService,
  ) {}

  @Access(TALLY)
  @Get()
  @ZodResponse({ status: 200, type: TallyViewDto })
  getTally(@CurrentUser() user: AuthUser) {
    return this.tally.view(user);
  }

  // Tally parties waiting to be linked, from the company being worked in or another the user may open.
  @Access({ nav: ['customers'] })
  @Get('parties')
  @ZodResponse({ status: 200, type: TallyPartyListDto })
  listTallyParties(@CurrentUser() user: AuthUser, @Query() { companyId }: TallyPartyQueryDto) {
    if (companyId && !user.companyIds.includes(companyId)) throw new AppError('forbidden', 403, "You don't have access to this company.");
    return this.masters.parties(companyId ?? companyOf(user));
  }

  @Access({ nav: ['customers'], can: 'manageMasters' })
  @Post('parties/import')
  importTallyParties(@CurrentUser() user: AuthUser) {
    return this.masters.importParties(companyOf(user), { name: user.name, role: user.role, companyId: companyOf(user) });
  }

  @Access(SETUP)
  @Put('settings')
  @ZodResponse({ status: 200, type: TallyViewDto })
  saveTallySettings(@CurrentUser() user: AuthUser, @Body() body: TallySettingsInputDto) {
    return this.tally.saveSettings(user, body);
  }

  @Access(SETUP)
  @Post('key')
  @ZodResponse({ status: 201, type: TallyKeyDto })
  issueConnectorKey(@CurrentUser() user: AuthUser) {
    return this.tally.issueKey(user);
  }

  @Access(SETUP)
  @Put('key')
  @ZodResponse({ status: 200, type: TallyKeyDto })
  setConnectorKey(@CurrentUser() user: AuthUser, @Body() body: UpdateTallyKeyInputDto) {
    return this.tally.setKey(user, body.key);
  }

  @Access({ nav: ['tally', 'orders', 'customers'] })
  @Post('sync')
  @ZodResponse({ status: 201, type: TallySyncDto })
  syncTally(@CurrentUser() user: AuthUser) {
    return this.tally.syncNow(user);
  }

  @Access({ nav: ['tally', 'orders', 'customers'] })
  @Get('commands/:id')
  @ZodResponse({ status: 200, type: TallyCommandDto })
  getTallyCommand(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.tally.command(user, id);
  }

  @Access(TALLY)
  @Post('errors/:id/retry')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: TallyViewDto })
  retryTallyError(@CurrentUser() user: AuthUser, @Param() { id }: IdParam) {
    return this.tally.retry(user, id);
  }

  @Access(TALLY)
  @Post('errors/:id/resolve')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: TallyViewDto })
  resolveTallyError(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: TallyResolveInputDto) {
    return this.tally.resolve(user, id, body.resolution);
  }

  @Access(SETUP)
  @Post('errors/:id/confirm-cancellations')
  @HttpCode(200)
  @ZodResponse({ status: 200, type: TallyViewDto })
  confirmBrakeCancellations(@CurrentUser() user: AuthUser, @Param() { id }: IdParam, @Body() body: ConfirmBrakeInputDto) {
    return this.tally.confirmBrakeCancellations(user, id, body);
  }

  @Access(MANUAL)
  @Post('invoices')
  @ZodResponse({ status: 201, type: TallyViewDto })
  enterInvoiceManually(@CurrentUser() user: AuthUser, @Body() body: ManualInvoiceInputDto) {
    return this.tally.manualInvoice(user, body);
  }

  @Access(MANUAL)
  @Post('invoice-pdfs')
  @ZodResponse({ status: 201, type: PdfUploadDto })
  uploadInvoicePdf() {
    return this.tally.pdfUpload();
  }

  @Access(SETUP)
  @Get('connectors')
  listConnectors(@CurrentUser() user: AuthUser, @Query('companyId') companyId?: string) {
    const target = companyId ?? companyOf(user);
    if (!user.companyIds.includes(target)) throw new AppError('forbidden', 403, "You don't have access to this company.");
    return this.tally.listConnectors(user, target);
  }

  @Access(SETUP)
  @Post('connectors')
  registerConnector(@CurrentUser() user: AuthUser, @Body() body: RegisterConnectorDto) {
    if (!user.companyIds.includes(body.companyId)) throw new AppError('forbidden', 403, "You don't have access to this company.");
    return this.tally.registerConnector(user, body);
  }

  @Access(SETUP)
  @Post('connectors/:connectorId/token')
  issueConnectorToken(
    @CurrentUser() user: AuthUser,
    @Param('connectorId') connectorId: string,
    @Body() body: IssueConnectorTokenDto,
  ) {
    if (!user.companyIds.includes(body.companyId)) throw new AppError('forbidden', 403, "You don't have access to this company.");
    return this.tally.issueConnectorToken(user, body.companyId, connectorId);
  }

  @Access(SETUP)
  @Post('connectors/:connectorId/revoke')
  revokeConnector(
    @CurrentUser() user: AuthUser,
    @Param('connectorId') connectorId: string,
    @Body() body: RevokeConnectorDto,
  ) {
    if (!user.companyIds.includes(body.companyId)) throw new AppError('forbidden', 403, "You don't have access to this company.");
    return this.tally.revokeConnector(user, body.companyId, connectorId);
  }
}
