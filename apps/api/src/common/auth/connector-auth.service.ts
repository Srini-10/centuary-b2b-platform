import { createHash, timingSafeEqual } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import type { Db } from '../../database/client.js';
import { DB } from '../../database/database.module.js';
import { connectors, tallySettings } from '../../database/schema/index.js';
import { AppError } from '../errors/app-error.js';
import { TokensService } from './tokens.service.js';
import type { ConnectorContext } from './decorators.js';

export const hashConnectorKey = (key: string) => createHash('sha256').update(key).digest('hex');

// The Tally connector signs in with either a company-scoped token or the key issued on the Tally screen.
@Injectable()
export class ConnectorAuthService {
  constructor(
    @Inject(DB) private readonly db: Db,
    private readonly tokens: TokensService,
  ) {}

  async verify(header: string | undefined): Promise<ConnectorContext> {
    const key = header?.startsWith('Bearer ') ? header.slice(7) : '';
    if (!key) throw new AppError('unauthorized', 401, 'The connector key is missing.');

    const isJwt = key.includes('.') && key.split('.').length === 3;
    if (isJwt) return this.verifyScopedJwt(key);
    return this.verifyLegacyKey(key);
  }

  private async verifyScopedJwt(key: string): Promise<ConnectorContext> {
    let scoped;
    try {
      scoped = await this.tokens.verifyConnectorToken(key);
    } catch (tokenErr: unknown) {
      if (tokenErr instanceof AppError) throw tokenErr;
      throw new AppError('unauthorized', 401, 'The connector key is invalid or has expired.');
    }

    if (!scoped.connectorId || !scoped.companyId || !scoped.jti || scoped.connectorId === 'legacy_connector') {
      throw new AppError('unauthorized', 401, 'Connector token is missing required claims.');
    }

    try {
      const [connector] = await this.db
        .select()
        .from(connectors)
        .where(and(eq(connectors.companyId, scoped.companyId), eq(connectors.connectorId, scoped.connectorId)));

      if (!connector) throw new AppError('unauthorized', 401, 'Connector is not registered.');
      if (connector.status !== 'active') throw new AppError('unauthorized', 401, 'Connector is revoked or inactive.');

      const now = new Date();
      const isCurrent = connector.tokenId === scoped.jti;
      const isPrevious =
        connector.previousTokenId === scoped.jti &&
        connector.previousTokenExpiresAt !== null &&
        connector.previousTokenExpiresAt > now;

      if (!isCurrent && !isPrevious) {
        throw new AppError('unauthorized', 401, 'Connector token has been rotated or revoked.');
      }

      await this.db.update(connectors).set({ lastSeenAt: now }).where(eq(connectors.id, connector.id));
      return { connectorId: scoped.connectorId, companyId: scoped.companyId };
    } catch (dbErr: unknown) {
      if (dbErr instanceof AppError) throw dbErr;
      throw new AppError('internal_error', 500, 'Database error during connector verification.');
    }
  }

  private async verifyLegacyKey(key: string): Promise<ConnectorContext> {
    try {
      const [row] = await this.db.select({ keyHash: tallySettings.keyHash }).from(tallySettings).where(eq(tallySettings.id, 1));
      const expected = row?.keyHash ? Buffer.from(row.keyHash, 'hex') : null;
      const given = Buffer.from(hashConnectorKey(key), 'hex');
      if (expected?.length === given.length && timingSafeEqual(expected, given)) {
        return { connectorId: 'legacy_connector' };
      }
      throw new AppError('unauthorized', 401, 'The connector key is invalid or has expired.');
    } catch (legacyErr: unknown) {
      if (legacyErr instanceof AppError) throw legacyErr;
      throw new AppError('internal_error', 500, 'Database error during connector key verification.');
    }
  }
}
