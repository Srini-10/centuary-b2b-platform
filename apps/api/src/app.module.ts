/* eslint-disable @typescript-eslint/no-explicit-any */
import { randomUUID } from 'node:crypto';
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { LoggerModule } from 'nestjs-pino';
import { ZodSerializerInterceptor, ZodValidationPipe } from 'nestjs-zod';
import { AuditModule } from './common/audit/audit.module.js';
import { AuthCoreModule } from './common/auth/auth-core.module.js';
import { AuthGuard } from './common/auth/auth.guard.js';
import { ProblemFilter } from './common/errors/problem.filter.js';
import { StorageModule } from './common/storage/storage.module.js';
import { loadEnv } from './config/env.js';
import { DatabaseModule } from './database/database.module.js';
import { AccountModule } from './modules/account/account.module.js';
import { AgentsModule } from './modules/agents/agents.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { CartsModule } from './modules/carts/carts.module.js';
import { CatalogModule } from './modules/catalog/catalog.module.js';
import { CompaniesModule } from './modules/companies/companies.module.js';
import { CustomersModule } from './modules/customers/customers.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { DevicesModule } from './modules/devices/devices.module.js';
import { DocumentsModule } from './modules/documents/documents.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { InvoicesModule } from './modules/invoices/invoices.module.js';
import { OffersModule } from './modules/offers/offers.module.js';
import { OrdersModule } from './modules/orders/orders.module.js';
import { PackingModule } from './modules/packing/packing.module.js';
import { RequestsModule } from './modules/requests/requests.module.js';
import { ReportsModule } from './modules/reports/reports.module.js';
import { StaffModule } from './modules/staff/staff.module.js';
import { TallyModule } from './modules/tally/tally.module.js';
import { NotificationsModule } from './modules/notifications/notifications.module.js';

@Module({
  imports: [
    LoggerModule.forRootAsync({
      useFactory: () => {
        const env = loadEnv();
        return {
          pinoHttp: {
            level: env.LOG_LEVEL,
            transport: env.NODE_ENV === 'development' ? { target: 'pino-pretty' } : undefined,
            redact: ['req.headers.authorization', 'req.headers.cookie', 'res.headers["set-cookie"]'],
            genReqId: (req: any) => (req.headers['x-request-id'] as string) || (req.id as string) || randomUUID(),
            customProps: (req: any) => ({
              companyId: req.headers?.['x-cz-company'] ?? undefined,
              client: req.headers?.['x-cz-client'] ?? undefined,
            }),
            customLogLevel: (_req: any, res: any, err: any) => {
              if (res.statusCode >= 500 || err) return 'error';
              if (res.statusCode >= 400) return 'warn';
              return 'info';
            },
            customSuccessMessage: (req: any, res: any, responseTime: number) =>
              `${req.method} ${req.url} -> ${res.statusCode} (${Math.round(responseTime)}ms)`,
            customErrorMessage: (req: any, res: any, err: any) =>
              `${req.method} ${req.url} -> ${res.statusCode} ERROR: ${err?.message ?? 'Request error'}`,
          },
        };
      },
    }),
    DatabaseModule,
    AuthCoreModule,
    AuditModule,
    StorageModule,
    AuthModule,
    HealthModule,
    StaffModule,
    CompaniesModule,
    CatalogModule,
    AgentsModule,
    CustomersModule,
    DashboardModule,
    DevicesModule,
    AccountModule,
    CartsModule,
    OrdersModule,
    PackingModule,
    InvoicesModule,
    RequestsModule,
    ReportsModule,
    OffersModule,
    DocumentsModule,
    TallyModule,
    NotificationsModule,
  ],
  providers: [
    { provide: APP_PIPE, useClass: ZodValidationPipe },
    { provide: APP_INTERCEPTOR, useClass: ZodSerializerInterceptor },
    { provide: APP_FILTER, useClass: ProblemFilter },
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
