import { COMPANY_HEADER } from '@cz/contracts';
import { ROLES, type StaffRole } from '@cz/domain';
import { type CanActivate, type ExecutionContext, Injectable, Logger } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { loadEnv } from '../../config/env.js';
import { AppError } from '../errors/app-error.js';
import { CompanyAccessService } from './company-access.service.js';
import { ConnectorAuthService } from './connector-auth.service.js';
import { ACCESS, type AccessRule, ALLOW_PASSWORD_CHANGE, IS_PUBLIC } from './decorators.js';
import { type AuthUser, roleLabel, type TokenUser, TokensService } from './tokens.service.js';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

@Injectable()
export class AuthGuard implements CanActivate {
  private readonly adminOrigin = loadEnv().ADMIN_ORIGIN;
  private readonly logger = new Logger(AuthGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: TokensService,
    private readonly connector: ConnectorAuthService,
    private readonly companies: CompanyAccessService,
  ) {}

  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<FastifyRequest & { user?: AuthUser }>();
    const cookieToken = request.cookies?.[this.tokens.cookies.access];
    const cookieSession = Boolean(cookieToken || request.cookies?.[this.tokens.cookies.refresh]);
    if ((cookieSession || request.url.startsWith('/v1/auth/web/')) && !SAFE_METHODS.has(request.method)) this.assertAdminOrigin(request);

    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;
    const rule = this.reflector.getAllAndOverride<AccessRule | undefined>(ACCESS, targets);
    // Connector routes take only the connector's key, and the key opens nothing else.
    if (rule && 'connector' in rule) {
      const conn = await this.connector.verify(request.headers.authorization);
      (request as { connector?: unknown }).connector = conn;
      return true;
    }

    const header = request.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : cookieToken;
    if (!token) throw new AppError('unauthorized', 401, 'Sign in to continue.');
    const user = await this.tokens.verifyAccess(token).catch(() => {
      throw new AppError('unauthorized', 401, 'Your session has expired. Sign in again.');
    });
    if (user.mustChangePassword && !this.reflector.getAllAndOverride<boolean>(ALLOW_PASSWORD_CHANGE, targets))
      throw new AppError('password_change_required', 403, 'Change your password to continue.');
    if (!rule) this.logger.error(`${request.method} ${request.routeOptions.url} has no @Access rule`);
    if (!rule || !allows(rule, user)) throw new AppError('forbidden', 403, `The ${roleLabel(user)} role cannot do this.`);
    const companyHeader = request.url.startsWith('/v1/auth/me') ? undefined : request.headers[COMPANY_HEADER];
    request.user = { ...user, ...(await this.companies.resolve(user, companyHeader)) };
    return true;
  }

  // Cookie sessions only accept mutations from the admin app: custom header plus matching Origin.
  private assertAdminOrigin(request: FastifyRequest) {
    const origin = request.headers.origin;
    if (request.headers['x-cz-client'] !== 'admin' || (origin && origin !== this.adminOrigin))
      throw new AppError('forbidden', 403, 'Request blocked.');
  }
}

function allows(rule: AccessRule, user: TokenUser) {
  if ('any' in rule) return true;
  if ('connector' in rule) return false;
  if ('app' in rule) return user.kind !== 'staff' && rule.app.includes(user.role as 'agent' | 'customer');
  if (user.kind !== 'staff') return false;
  const role = ROLES[user.role as StaffRole];
  const can = typeof rule.can === 'string' ? [rule.can] : rule.can;
  return (!rule.nav || rule.nav.some((key) => role.nav.includes(key))) && (!can || can.some((capability) => role.can[capability]));
}
