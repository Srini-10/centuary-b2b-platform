import type { AppRole, Capability, NavKey } from '@cz/domain';
import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import type { AuthUser } from './tokens.service.js';

export const IS_PUBLIC = 'isPublic';
export const ALLOW_PASSWORD_CHANGE = 'allowPasswordChange';
export const ACCESS = 'access';

// Staff pass when their role has one of the menus (and one of the capabilities, if named); app users by role; the Tally connector by its key.
export type AccessRule =
  | { any: true }
  | { nav?: readonly NavKey[]; can?: Capability | readonly Capability[] }
  | { app: readonly AppRole[] }
  | { connector: true };

export const Public = () => SetMetadata(IS_PUBLIC, true);

export const AllowPasswordChange = () => SetMetadata(ALLOW_PASSWORD_CHANGE, true);

export const Access = (rule: AccessRule) => SetMetadata(ACCESS, rule);

export const CurrentUser = createParamDecorator(
  (_: unknown, context: ExecutionContext): AuthUser => context.switchToHttp().getRequest<{ user: AuthUser }>().user,
);

export interface ConnectorContext {
  connectorId: string;
  companyId?: string;
}

export const CurrentConnector = createParamDecorator(
  (_: unknown, context: ExecutionContext): ConnectorContext =>
    context.switchToHttp().getRequest<{ connector: ConnectorContext }>().connector,
);
