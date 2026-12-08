import { type Report, reportQuerySchema, reportSchema, reportTabSchema } from '@cz/contracts';
import { istDate } from '@cz/domain';
import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOkResponse, ApiProduces, ApiTags } from '@nestjs/swagger';
import type { FastifyReply } from 'fastify';
import { createZodDto, ZodResponse } from 'nestjs-zod';
import { z } from 'zod';
import { Access, CurrentUser } from '../../common/auth/decorators.js';
import type { AuthUser } from '../../common/auth/tokens.service.js';
import { ReportsService } from './reports.service.js';

class ReportQueryDto extends createZodDto(reportQuerySchema) {}
class ReportDto extends createZodDto(reportSchema) {}
// The tab is part of the path, so an unknown book fails validation before the query runs.
class ReportTabParamDto extends createZodDto(z.object({ tab: reportTabSchema })) {}

@ApiTags('reports')
@Controller('reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  // Finance and Admin hold the Reports menu; the guard enforces the same rule as the sidebar.
  @Access({ nav: ['reports'] })
  @Get(':tab/export')
  @ApiProduces('text/csv')
  @ApiOkResponse({ description: 'The report as CSV', content: { 'text/csv': { schema: { type: 'string' } } } })
  async exportReport(
    @CurrentUser() user: AuthUser,
    @Param() { tab }: ReportTabParamDto,
    @Query() query: ReportQueryDto,
    @Res({ passthrough: true }) reply: FastifyReply,
  ) {
    reply
      .header('content-type', 'text/csv; charset=utf-8')
      .header('content-disposition', `attachment; filename="${tab}-report-${istDate(Date.now())}.csv"`);
    return this.reports.exportCsv(tab, query, user);
  }

  @Access({ nav: ['reports'] })
  @Get(':tab')
  @ZodResponse({ status: 200, type: ReportDto })
  getReport(@CurrentUser() user: AuthUser, @Param() { tab }: ReportTabParamDto, @Query() query: ReportQueryDto): Promise<Report> {
    return this.reports.get(tab, query, user);
  }
}
